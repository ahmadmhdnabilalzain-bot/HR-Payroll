#!/usr/bin/env bash
# Takes one logical backup of the payroll database with pg_dump (custom
# format) as the read-only payroll_backup role, into a directory OUTSIDE
# this repository, and prints its sha256.
#
#   VERIFY_DATABASE_URL=postgres://payroll_backup:...@host:5432/payroll \
#     deploy/backup.sh --dest /srv/backups/payroll [--keep 30]
#
# VERIFY_DATABASE_URL is the same variable the audit chain check reads
# (the payroll_backup login, deploy/init-roles.sql). Needs pg_dump 16 on
# the PATH and a network route to the database (the compose file does
# not publish it; see docs/ops/runbook.md section 4).
#
# The dump is NOT encrypted by this script: sealed fields are cipher
# text in it, but names, e-mails and the audit log are in clear. Encrypt
# and copy it off the host (runbook section 4).
#
# Exit codes: 0 dump written, 1 the dump or a check failed,
# 2 usage or a refusal (missing variable, destination inside the repo).
set -euo pipefail

usage() {
  echo "usage: deploy/backup.sh --dest DIR [--keep N]" >&2
  echo "  --dest DIR  directory for the dump (outside the repository)" >&2
  echo "  --keep N    afterwards keep only the newest N dumps (N >= 1)" >&2
  exit 2
}

die() {
  echo "backup: $1" >&2
  exit "${2:-1}"
}

dest=""
keep=""
while [ "$#" -gt 0 ]; do
  case "$1" in
    --dest) [ "$#" -ge 2 ] || usage; dest="$2"; shift 2 ;;
    --keep) [ "$#" -ge 2 ] || usage; keep="$2"; shift 2 ;;
    -h|--help) usage ;;
    *) echo "backup: unknown argument $1" >&2; usage ;;
  esac
done
[ -n "$dest" ] || usage
if [ -n "$keep" ]; then
  case "$keep" in
    ''|*[!0-9]*) die "--keep must be a whole number" 2 ;;
  esac
  [ "$keep" -ge 1 ] || die "--keep must be at least 1" 2
fi

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
repo="$(dirname "$here")"

# Refuse a destination inside the repository (a dump holds personal
# data and must never be committed), whether or not it exists yet.
dest_abs="$(realpath -m -- "$dest")"
case "$dest_abs/" in
  "$repo"/*) die "refusing to write inside the repository ($repo)" 2 ;;
esac

[ -n "${VERIFY_DATABASE_URL:-}" ] || die "VERIFY_DATABASE_URL is required" 2
command -v pg_dump >/dev/null 2>&1 || die "pg_dump not found" 2

url_re='^postgres(ql)?://([^:/@]+):([^@]+)@([^:/?]+)(:([0-9]+))?/([^?]+)'
[[ "$VERIFY_DATABASE_URL" =~ $url_re ]] \
  || die "VERIFY_DATABASE_URL is not postgres://user:password@host/db" 2
user="${BASH_REMATCH[2]}"
pass="${BASH_REMATCH[3]}"
host="${BASH_REMATCH[4]}"
port="${BASH_REMATCH[6]:-5432}"
db="${BASH_REMATCH[7]}"
[ "$user" = payroll_backup ] \
  || die "VERIFY_DATABASE_URL must use the payroll_backup role" 2

umask 077
mkdir -p -- "$dest_abs"
stamp="$(date -u +%Y%m%dT%H%M%SZ)"
file="$dest_abs/payroll-$stamp.dump"
[ ! -e "$file" ] || die "$file already exists" 1
partial="$file.partial"
trap 'rm -f -- "$partial"' EXIT

PGPASSWORD="$pass" pg_dump -h "$host" -p "$port" -U "$user" -d "$db" \
  --format=custom --no-password --file="$partial" \
  || die "pg_dump failed" 1
[ -s "$partial" ] || die "pg_dump wrote an empty file" 1
mv -- "$partial" "$file"

sum="$(sha256sum -- "$file" | cut -d' ' -f1)"
printf '%s  %s\n' "$sum" "$(basename -- "$file")" > "$file.sha256"
size="$(wc -c < "$file" | tr -d ' ')"
echo "backup: wrote $file ($size bytes)"
echo "backup: sha256 $sum"

if [ -n "$keep" ]; then
  # Newest first by name (the stamp sorts as time); only our own files.
  mapfile -t all < <(find "$dest_abs" -maxdepth 1 -type f \
    -name 'payroll-????????T??????Z.dump' | sort -r)
  i=0
  for old in "${all[@]}"; do
    i=$((i + 1))
    if [ "$i" -gt "$keep" ]; then
      rm -f -- "$old" "$old.sha256"
      echo "backup: removed old dump $(basename -- "$old")"
    fi
  done
fi
echo "backup: done (not encrypted; encrypt and copy it off the host)"
