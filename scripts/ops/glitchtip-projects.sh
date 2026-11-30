#!/usr/bin/env bash
# One GlitchTip project per client, from a list file, via the API.
# Dry-run by default. --apply creates the missing projects.
#   (token in GLITCHTIP_API_TOKEN) scripts/ops/glitchtip-projects.sh \
#     --env-file deploy/ops/.env --clients clients.txt [--apply]
# The API paths are NOT hard-coded: set them from the installed
# version's own API page (docs/ops/ops-scripts.md, section 2).
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=lib.sh
. "$HERE/lib.sh"

usage() {
  cat <<'USAGE'
Usage: glitchtip-projects.sh --clients FILE [--env-file FILE]
                             [--apply] [--help]
FILE: one client slug per line (a-z, 0-9, hyphen); # starts a comment.
Needs GLITCHTIP_URL, GLITCHTIP_PROJECT_LIST_PATH,
GLITCHTIP_PROJECT_CREATE_PATH and, with --apply, GLITCHTIP_API_TOKEN
in the environment (never in a file). Existing projects are skipped.
Exit: 0 ok, 1 failure, 2 usage or placeholder.
USAGE
}

CLIENTS=""
while [ $# -gt 0 ]; do
  case "$1" in
    --apply) APPLY=1 ;;
    --env-file) ENV_FILE="${2:-}"; shift ;;
    --clients) CLIENTS="${2:-}"; shift ;;
    --help | -h) usage; exit 0 ;;
    *) usage >&2; die "unknown argument: $1" ;;
  esac
  shift
done
[ -n "$CLIENTS" ] || { usage >&2; die "--clients is required"; }
[ -f "$CLIENTS" ] || die "clients file not found: $CLIENTS"
if [ -n "$ENV_FILE" ] && [ ! -f "$ENV_FILE" ]; then
  die "env file not found: $ENV_FILE"
fi

mode_banner
require_cfg GLITCHTIP_URL GLITCHTIP_PROJECT_LIST_PATH \
  GLITCHTIP_PROJECT_CREATE_PATH
[ "$APPLY" -eq 0 ] || require_cfg GLITCHTIP_API_TOKEN

BASE="$(cfg GLITCHTIP_URL)"; BASE="${BASE%/}"
LIST_URL="$BASE$(cfg GLITCHTIP_PROJECT_LIST_PATH)"
CREATE_URL="$BASE$(cfg GLITCHTIP_PROJECT_CREATE_PATH)"

slugs=()
while IFS= read -r line || [ -n "$line" ]; do
  line="${line%%#*}"
  line="$(echo "$line" | tr -d '[:space:]')"
  [ -n "$line" ] || continue
  [[ "$line" =~ ^[a-z0-9][a-z0-9-]*$ ]] ||
    die "bad client slug in $CLIENTS: $line" 1
  slugs+=("$line")
done < "$CLIENTS"
[ "${#slugs[@]}" -gt 0 ] || die "no clients in $CLIENTS" 1

existing=""
if [ "$APPLY" -eq 1 ]; then
  existing="$(curl -fsS --max-time 20 \
    -H "Authorization: Bearer $(cfg GLITCHTIP_API_TOKEN)" "$LIST_URL")"
else
  say "would GET $LIST_URL (token sent as a bearer header)"
fi

for slug in "${slugs[@]}"; do
  if [ "$APPLY" -eq 1 ] && printf '%s' "$existing" |
    grep -q "\"$slug\""; then
    say "skip: $slug already exists"
    continue
  fi
  body="{\"name\":\"$slug\"}"
  if [ "$APPLY" -eq 1 ]; then
    curl -fsS --max-time 20 -X POST \
      -H "Authorization: Bearer $(cfg GLITCHTIP_API_TOKEN)" \
      -H "Content-Type: application/json" -d "$body" "$CREATE_URL" \
      > /dev/null
    say "created: $slug"
  else
    say "would POST $CREATE_URL body $body"
  fi
done
say "next (manual): copy each project's DSN from its settings page"
say "  into that client's deployment only. No DSN is read here."
