#!/usr/bin/env bash
# Install GlitchTip (own Postgres, no expiry) from deploy/ops.
# Dry-run by default: prints what it would do. --apply acts.
#   scripts/ops/glitchtip-install.sh --env-file deploy/ops/.env [--apply]
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=lib.sh
. "$HERE/lib.sh"
ROOT="$(cd "$HERE/../.." && pwd)"

usage() {
  cat <<'USAGE'
Usage: glitchtip-install.sh --env-file FILE [--apply] [--help]
Checks the env file (no placeholders, cleanup off), validates the
compose file, then starts GlitchTip. Without --apply nothing runs.
Exit: 0 ok, 1 check failed, 2 usage or placeholder.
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
require_cfg GLITCHTIP_IMAGE GLITCHTIP_POSTGRES_IMAGE POSTGRES_PASSWORD \
  SECRET_KEY EMAIL_URL DEFAULT_FROM_EMAIL GLITCHTIP_DOMAIN \
  GLITCHTIP_RETENTION_DAYS GLITCHTIP_COLD_STORAGE_BUCKET

[ "$(cfg GLITCHTIP_COLD_STORAGE_CLEANUP_ENABLED)" = "false" ] ||
  die "GLITCHTIP_COLD_STORAGE_CLEANUP_ENABLED must be false" 1
[ "$(cfg GLITCHTIP_ENABLE_DUCKDB)" = "true" ] ||
  die "GLITCHTIP_ENABLE_DUCKDB must be true (cold storage)" 1
case "$(cfg GLITCHTIP_DOMAIN)" in
  https://*) ;;
  *) die "GLITCHTIP_DOMAIN must start with https://" 1 ;;
esac
say "checks: env file ok (names only reported, values never printed)"

COMPOSE=(docker compose --env-file "$ENV_FILE"
  -f "$ROOT/deploy/ops/glitchtip-compose.yml")
run "${COMPOSE[@]}" config --quiet
run "${COMPOSE[@]}" pull
run "${COMPOSE[@]}" up -d
say "next (manual): create the first user, then set"
say "  ENABLE_USER_REGISTRATION=false and re-run with --apply."
say "next (manual): put nginx with TLS in front (client_max_body_size"
say "  40M). Confirm on a test install that nothing expires."
