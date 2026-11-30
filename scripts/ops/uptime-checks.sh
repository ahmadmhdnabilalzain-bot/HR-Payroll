#!/usr/bin/env bash
# Check API health and web URLs from a list; exit 1 if any fails.
# Dry-run by default; cron uses --apply.
#   scripts/ops/uptime-checks.sh --urls urls.txt [--apply]
# List lines: "name url"; # starts a comment.
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=lib.sh
. "$HERE/lib.sh"

usage() {
  cat <<'USAGE'
Usage: uptime-checks.sh --urls FILE [--timeout SECONDS] [--apply]
Each line: name url (for example api-health https://api.fictional.test
/healthz). Success is HTTP 2xx within the timeout (default 10).
Prints one line per check; exit 0 all ok, 1 any failed, 2 usage.
Cron example (every minute, mail on failure by MAILTO):
  * * * * * /path/scripts/ops/uptime-checks.sh --urls /path/u.txt --apply
USAGE
}

URLS=""; TIMEOUT=10
while [ $# -gt 0 ]; do
  case "$1" in
    --apply) APPLY=1 ;;
    --urls) URLS="${2:-}"; shift ;;
    --timeout) TIMEOUT="${2:-}"; shift ;;
    --help | -h) usage; exit 0 ;;
    *) usage >&2; die "unknown argument: $1" ;;
  esac
  shift
done
[ -n "$URLS" ] || { usage >&2; die "--urls is required"; }
[ -f "$URLS" ] || die "urls file not found: $URLS"
[[ "$TIMEOUT" =~ ^[0-9]+$ ]] || die "--timeout must be a number"

mode_banner
fail=0; n=0
while IFS= read -r line || [ -n "$line" ]; do
  line="${line%%#*}"
  read -r name url extra <<<"$line" || true
  [ -n "${name:-}" ] || continue
  [ -n "${url:-}" ] && [ -z "${extra:-}" ] ||
    die "bad line (want: name url): $name" 
  if is_placeholder "$url"; then
    die "refusing: $name has a placeholder url"
  fi
  [[ "$url" =~ ^https?:// ]] || die "$name: url must be http(s)"
  n=$((n + 1))
  if [ "$APPLY" -eq 0 ]; then
    say "would GET $name $url (timeout ${TIMEOUT}s)"
    continue
  fi
  if code="$(curl -sS -o /dev/null -w '%{http_code}' \
    --max-time "$TIMEOUT" "$url")" && [[ "$code" =~ ^2 ]]; then
    say "ok   $name $code"
  else
    say "FAIL $name ${code:-no-answer}"
    fail=1
  fi
done < "$URLS"
[ "$n" -gt 0 ] || die "no checks in $URLS" 1
exit "$fail"
