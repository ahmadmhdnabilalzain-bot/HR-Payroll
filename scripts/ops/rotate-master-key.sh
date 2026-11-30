#!/usr/bin/env bash
# Wrapper for `main.ts rotate-master-key` with pre-checks.
# Dry-run by default. Steps follow docs/ops/runbook.md section 5.
#   scripts/ops/rotate-master-key.sh --env-file deploy/.env [--apply]
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=lib.sh
. "$HERE/lib.sh"
ROOT="$(cd "$HERE/../.." && pwd)"

usage() {
  cat <<'USAGE'
Usage: rotate-master-key.sh --env-file FILE [--apply] [--help]
FILE must already hold the NEW PAYROLL_MASTER_KEY, the OLD key in
PAYROLL_MASTER_KEY_PREVIOUS, and JOBS_LIST_DATABASE_URL, and the API
must have been restarted with them. Pre-checks: keys differ and decode
to 32 bytes. --apply runs the job up to 3 times until pending is 0.
Back up the database first. Removing the old key is a manual step.
Exit: 0 ok, 1 failure, 2 usage or placeholder.
USAGE
}

while [ $# -gt 0 ]; do
  case "$1" in
    --apply) APPLY=1 ;;
    --env-file) ENV_FILE="${2:-}"; shift ;;
    --help | -h) usage; exit 0 ;;
    *) usage >&2; die "unknown argument: $1" ;;
  esac
  shift
done
[ -n "$ENV_FILE" ] || { usage >&2; die "--env-file is required"; }
[ -f "$ENV_FILE" ] || die "env file not found: $ENV_FILE"

mode_banner
require_cfg PAYROLL_MASTER_KEY PAYROLL_MASTER_KEY_PREVIOUS \
  JOBS_LIST_DATABASE_URL DATABASE_URL RECEIPTS_DIR

NEW="$(cfg PAYROLL_MASTER_KEY)"
PREV="$(cfg PAYROLL_MASTER_KEY_PREVIOUS)"
newest_prev="${PREV%%,*}"
[ "$NEW" != "$newest_prev" ] ||
  die "new key equals the newest previous key" 1
for k in "$NEW" "${PREV//,/ }"; do
  for one in $k; do
    bytes="$(printf '%s' "$one" | base64 -d 2>/dev/null | wc -c)"
    [ "$bytes" -eq 32 ] || die "a key does not decode to 32 bytes" 1
  done
done
say "checks: keys differ, each decodes to 32 bytes"
say "reminder: take and test a database backup first (runbook 5)."

CMD=(node --import tsx packages/api/src/main.ts rotate-master-key)
if [ "$APPLY" -eq 0 ]; then
  say "would export the key and database names from $ENV_FILE"
  say "would run (up to 3 times): ${CMD[*]}"
else
  for name in PAYROLL_MASTER_KEY PAYROLL_MASTER_KEY_PREVIOUS \
    JOBS_LIST_DATABASE_URL DATABASE_URL MIGRATE_DATABASE_URL \
    RECEIPTS_DIR PORT; do
    v="$(cfg "$name")"
    [ -z "$v" ] || export "$name=$v"
  done
  cd "$ROOT"
  done_ok=0
  for attempt in 1 2 3; do
    out="$("${CMD[@]}" | tail -n 1)"
    say "attempt $attempt: $out"
    if printf '%s' "$out" | grep -q '"pending":0' &&
      printf '%s' "$out" | grep -q '"failed":0'; then
      done_ok=1; break
    fi
  done
  [ "$done_ok" -eq 1 ] || die "pending or failed not 0; keep old key" 1
fi
say "next (manual, only after pending 0 and failed 0 and a few"
say "  minutes for login states to expire): remove the old key from"
say "  PAYROLL_MASTER_KEY_PREVIOUS, except the OLDEST key, which stays"
say "  while phone fingerprints and action links exist. Restart."
