# Shared helpers for scripts/ops/*.sh. Sourced, never run directly.
# Dry-run is the default: nothing changes until --apply is given.

APPLY=0
ENV_FILE=""

die() { echo "error: $*" >&2; exit "${2:-2}"; }
say() { echo "$*"; }

# is_placeholder VALUE: true when empty or still a template value.
is_placeholder() {
  case "$1" in
    "" | *CHANGE_ME* | *"<"*">"* | *REPLACE_ME* | *TODO*) return 0 ;;
  esac
  return 1
}

# envget FILE KEY: last KEY=value in FILE; no sourcing, no execution.
envget() {
  local line
  line="$(grep -E "^[[:space:]]*(export[[:space:]]+)?$2=" "$1" \
    | tail -n 1 || true)"
  line="${line#*=}"
  line="${line%\"}"; line="${line#\"}"
  printf '%s' "$line"
}

# cfg KEY: process environment first, then the --env-file if any.
cfg() {
  local v="${!1-}"
  if [ -z "$v" ] && [ -n "$ENV_FILE" ] && [ -f "$ENV_FILE" ]; then
    v="$(envget "$ENV_FILE" "$1")"
  fi
  printf '%s' "$v"
}

# require_cfg KEY...: refuse to go on when a value is unset/placeholder.
# Names only are printed, never values.
require_cfg() {
  local k bad=0
  for k in "$@"; do
    if is_placeholder "$(cfg "$k")"; then
      echo "refusing: $k is unset or still a placeholder" >&2
      bad=1
    fi
  done
  [ "$bad" -eq 0 ] || exit 2
}

# run CMD...: print what would happen, or do it with --apply.
run() {
  if [ "$APPLY" -eq 1 ]; then
    say "run: $*"
    "$@"
  else
    say "would run: $*"
  fi
}

mode_banner() {
  if [ "$APPLY" -eq 1 ]; then say "mode: APPLY"
  else say "mode: dry-run (nothing changes; add --apply to act)"; fi
}
