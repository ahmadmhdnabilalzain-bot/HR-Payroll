#!/usr/bin/env bash
# Deploys the demo site on Render from a chosen branch, waits for it to go
# live and checks the page. Runs in GitHub Actions with the repository
# secret RENDER_API_KEY (never printed, never in git). It touches only a
# service whose name starts with "hr-payroll-" (LEDGER section 14).
set -euo pipefail

: "${RENDER_API_KEY:?no Render API key found: add a repository secret named RENDER_API_KEY}"
SERVICE_ID="${RENDER_SERVICE_ID:-srv-dc3urhajnfac73avp20g}"
BRANCH="${DEPLOY_BRANCH:?DEPLOY_BRANCH is required}"
API="https://api.render.com/v1"
auth=(-H "Authorization: Bearer ${RENDER_API_KEY}" -H "Accept: application/json")

name=$(curl -fsS "${auth[@]}" "${API}/services/${SERVICE_ID}" | jq -r '.name')
case "$name" in
  hr-payroll-*) echo "service: $name" ;;
  *) echo "refusing: service '$name' is not an hr-payroll-* resource" >&2
     exit 1 ;;
esac

current=$(curl -fsS "${auth[@]}" "${API}/services/${SERVICE_ID}" | jq -r '.branch')
echo "service branch now: $current"
if [ "${CHECK_ONLY:-}" = "1" ]; then
  echo "check only: the key works and the service is an hr-payroll-* one"
  exit 0
fi
if [ "$current" != "$BRANCH" ]; then
  echo "switching the service branch from $current to $BRANCH"
  curl -fsS -X PATCH "${auth[@]}" -H "Content-Type: application/json" \
    -d "{\"branch\":\"${BRANCH}\"}" "${API}/services/${SERVICE_ID}" >/dev/null
fi

deploy=$(curl -fsS -X POST "${auth[@]}" -H "Content-Type: application/json" \
  -d '{"clearCache":"clear"}' "${API}/services/${SERVICE_ID}/deploys")
id=$(echo "$deploy" | jq -r '.id')
echo "deploy started: $id"

status=""
for _ in $(seq 1 90); do
  sleep 10
  status=$(curl -fsS "${auth[@]}" "${API}/services/${SERVICE_ID}/deploys/${id}" \
    | jq -r '.status')
  echo "status: $status"
  case "$status" in
    live) break ;;
    build_failed|update_failed|canceled|deactivated)
      echo "deploy ended as $status" >&2; exit 1 ;;
  esac
done
[ "$status" = "live" ] || { echo "timed out waiting for live" >&2; exit 1; }

url=$(curl -fsS "${auth[@]}" "${API}/services/${SERVICE_ID}" \
  | jq -r '.serviceDetails.url')
echo "url: $url"
stamp=$(date +%s)
html=$(curl -fsS "${url}/?v=${stamp}")
echo "$html" | grep -q '<div id="root"' || {
  echo "page has no app root" >&2; exit 1; }
echo "smoke: the page answers and has the app root"
echo "DEPLOYED_URL=${url}" >> "${GITHUB_OUTPUT:-/dev/null}"
