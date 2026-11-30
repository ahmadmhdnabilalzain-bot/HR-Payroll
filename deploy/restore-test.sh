#!/usr/bin/env bash
# Restore test: restores a backup (deploy/backup.sh) into a scratch
# database next to the live one, compares per-table row counts with the
# source, recomputes every audit hash chain on the copy with the API's
# own verifyChain (deploy/verify-audit-chain.ts), prints PASS or FAIL
# and drops the scratch database.
#
#   VERIFY_DATABASE_URL=postgres://payroll_backup:...@host:5432/payroll \
#   POSTGRES_PASSWORD=... \
#     deploy/restore-test.sh --dir /srv/backups/payroll
#     deploy/restore-test.sh --dump /srv/backups/payroll/payroll-X.dump
#
# VERIFY_DATABASE_URL names the source (the payroll_backup login).
# POSTGRES_PASSWORD is the superuser's: restoring rows into tables with
# FORCE row-level security needs a superuser. The user "postgres" on the
# same host and port is used. The roles from deploy/init-roles.sql must
# already exist on that server (a dump carries no roles). Run it from a
# checkout with `pnpm install` done (the chain check uses tsx).
#
# Counts are compared with the LIVE source: writes made since the dump
# show up as a difference. Run it right after a fresh backup, or read a
# small difference with that in mind.
#
# Exit codes: 0 PASS, 1 FAIL (restore error, count or chain mismatch),
# 2 usage or setup error (nothing was restored).
set -euo pipefail

usage() {
  echo "usage: deploy/restore-test.sh (--dir DIR | --dump FILE)" >&2
  echo "  --dir DIR    use the newest payroll-*.dump in DIR" >&2
  echo "  --dump FILE  use this dump" >&2
  exit 2
}

dump=""
dir=""
while [ "$#" -gt 0 ]; do
  case "$1" in
    --dump) [ "$#" -ge 2 ] || usage; dump="$2"; shift 2 ;;
    --dir) [ "$#" -ge 2 ] || usage; dir="$2"; shift 2 ;;
    -h|--help) usage ;;
    *) echo "restore-test: unknown argument $1" >&2; usage ;;
  esac
done
if [ -n "$dump" ] && [ -n "$dir" ]; then usage; fi
if [ -z "$dump" ] && [ -z "$dir" ]; then usage; fi

setup_error() {
  echo "restore-test: $1" >&2
  exit 2
}

if [ -n "$dir" ]; then
  [ -d "$dir" ] || setup_error "no such directory: $dir"
  dump="$(find "$dir" -maxdepth 1 -type f \
    -name 'payroll-????????T??????Z.dump' | sort | tail -n 1)"
  [ -n "$dump" ] || setup_error "no payroll-*.dump in $dir"
fi
[ -f "$dump" ] || setup_error "no such dump: $dump"
[ -n "${VERIFY_DATABASE_URL:-}" ] \
  || setup_error "VERIFY_DATABASE_URL is required"
[ -n "${POSTGRES_PASSWORD:-}" ] \
  || setup_error "POSTGRES_PASSWORD is required"
for tool in psql pg_restore node sha256sum; do
  command -v "$tool" >/dev/null 2>&1 || setup_error "$tool not found"
done

url_re='^postgres(ql)?://([^:/@]+):([^@]+)@([^:/?]+)(:([0-9]+))?/([^?]+)'
[[ "$VERIFY_DATABASE_URL" =~ $url_re ]] \
  || setup_error "VERIFY_DATABASE_URL is not postgres://user:pw@host/db"
buser="${BASH_REMATCH[2]}"
bpass="${BASH_REMATCH[3]}"
host="${BASH_REMATCH[4]}"
port="${BASH_REMATCH[6]:-5432}"
src_db="${BASH_REMATCH[7]}"
[ "$buser" = payroll_backup ] \
  || setup_error "VERIFY_DATABASE_URL must use the payroll_backup role"

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
repo="$(dirname "$here")"
scratch="payroll_restore_test_$(date -u +%Y%m%d%H%M%S)_$$"
[ "$scratch" != "$src_db" ] || setup_error "scratch name clash"

# Superuser connection (admin) and backup-role connections (src, copy).
admin() {
  PGPASSWORD="$POSTGRES_PASSWORD" psql -h "$host" -p "$port" \
    -U postgres --no-psqlrc -v ON_ERROR_STOP=1 -X "$@"
}
as_backup() {
  local db="$1"; shift
  PGPASSWORD="$bpass" psql -h "$host" -p "$port" -U "$buser" -d "$db" \
    --no-psqlrc -v ON_ERROR_STOP=1 -X -At "$@"
}

# The recorded sha256, when the backup script wrote one beside the dump.
if [ -f "$dump.sha256" ]; then
  want="$(cut -d' ' -f1 < "$dump.sha256")"
  got="$(sha256sum -- "$dump" | cut -d' ' -f1)"
  if [ "$want" != "$got" ]; then
    echo "restore-test: FAIL dump does not match its .sha256" >&2
    exit 1
  fi
  echo "restore-test: sha256 matches ($got)"
else
  echo "restore-test: no .sha256 file beside the dump (not checked)"
fi

admin -qAt -c "SELECT 1" >/dev/null 2>&1 \
  || setup_error "cannot connect as postgres (POSTGRES_PASSWORD?)"
roles="$(admin -At -c "SELECT count(*) FROM pg_roles WHERE rolname IN \
('payroll_owner','payroll_runtime','payroll_backup','payroll_app')")"
[ "$roles" = 4 ] || setup_error \
  "the roles of deploy/init-roles.sql are missing on this server"

created=0
cleanup() {
  if [ "$created" = 1 ]; then
    if admin -q -c "DROP DATABASE IF EXISTS \"$scratch\" WITH (FORCE)" \
      >/dev/null 2>&1; then
      echo "restore-test: scratch database $scratch dropped"
    else
      echo "restore-test: COULD NOT DROP $scratch; drop it by hand" >&2
    fi
  fi
}
trap cleanup EXIT

fail() {
  echo "restore-test: FAIL $1" >&2
  echo "restore-test: FAIL"
  exit 1
}

admin -q -c "CREATE DATABASE \"$scratch\""
created=1
admin -q -c "GRANT CONNECT ON DATABASE \"$scratch\" TO payroll_backup"
echo "restore-test: restoring $(basename -- "$dump") into $scratch"
PGPASSWORD="$POSTGRES_PASSWORD" pg_restore -h "$host" -p "$port" \
  -U postgres -d "$scratch" --exit-on-error --no-password -- "$dump" \
  || fail "pg_restore failed"

# One "table|count" line per ordinary table in the public schema.
counts() {
  local db="$1" sql
  sql="$(as_backup "$db" -c "SELECT string_agg(format( \
'SELECT %L AS t, count(*) AS n FROM %I.%I', tablename, schemaname, \
tablename), ' UNION ALL ' ORDER BY tablename) FROM pg_tables \
WHERE schemaname = 'public'")"
  [ -n "$sql" ] || { echo "no tables in $db" >&2; return 1; }
  as_backup "$db" -F '|' -c "$sql" | sort
}
src_counts="$(counts "$src_db")" || fail "cannot count the source"
copy_counts="$(counts "$scratch")" || fail "cannot count the copy"
tables="$(printf '%s\n' "$src_counts" | wc -l | tr -d ' ')"
if [ "$src_counts" != "$copy_counts" ]; then
  echo "restore-test: row counts differ (source < > copy):" >&2
  diff <(printf '%s\n' "$src_counts") <(printf '%s\n' "$copy_counts") >&2 \
    || true
  fail "row counts differ (writes since the dump also cause this)"
fi
echo "restore-test: row counts match for $tables tables"

copy_url="postgres://$buser:$bpass@$host:$port/$scratch"
echo "restore-test: audit chains on the copy"
if ! (cd "$repo" && VERIFY_DATABASE_URL="$copy_url" \
  node --import tsx deploy/verify-audit-chain.ts); then
  fail "an audit chain is broken or could not be checked"
fi
echo "restore-test: PASS"
