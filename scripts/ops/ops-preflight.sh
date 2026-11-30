#!/usr/bin/env bash
# Run deploy/check-env.mjs against an env file and report.
# Dry-run by default; --apply runs the check.
#   scripts/ops/ops-preflight.sh --env-file deploy/.env \
#     [--target compose] [--apply]
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=lib.sh
. "$HERE/lib.sh"
ROOT="$(cd "$HERE/../.." && pwd)"

usage() {
  cat <<'USAGE'
Usage: ops-preflight.sh --env-file FILE [--target NAME] [--apply]
NAME: compose (default), api, migrate, serve or verify.
Prints variable names only, never values (check-env's own rule).
Exit: 0 pass, 1 fail, 2 usage.
USAGE
}

TARGET=compose
while [ $# -gt 0 ]; do
  case "$1" in
    --apply) APPLY=1 ;;
    --env-file) ENV_FILE="${2:-}"; shift ;;
    --target) TARGET="${2:-}"; shift ;;
    --help | -h) usage; exit 0 ;;
    *) usage >&2; die "unknown argument: $1" ;;
  esac
  shift
done
[ -n "$ENV_FILE" ] || { usage >&2; die "--env-file is required"; }
[ -f "$ENV_FILE" ] || die "env file not found: $ENV_FILE"
case "$TARGET" in
  compose | api | migrate | serve | verify) ;;
  *) die "unknown target: $TARGET" ;;
esac

mode_banner
if [ "$APPLY" -eq 0 ]; then
  say "would run: node deploy/check-env.mjs --target $TARGET" \
    "--file $ENV_FILE"
  exit 0
fi
cd "$ROOT"
if node deploy/check-env.mjs --target "$TARGET" --file "$ENV_FILE"; then
  say "preflight: PASS ($TARGET)"
else
  say "preflight: FAIL ($TARGET); fix the names listed above"
  exit 1
fi
