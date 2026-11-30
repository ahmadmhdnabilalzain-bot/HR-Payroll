#!/usr/bin/env bash
# Runs one heavy command (typecheck, vitest, a browser walk) in one of
# two machine-wide slots, so no more than two heavy jobs run at once:
#   scripts/heavy.sh pnpm -r typecheck
set -u
LOCKS=(/tmp/claude-0/heavy-1.lock /tmp/claude-0/heavy-2.lock)
mkdir -p /tmp/claude-0
while true; do
  for l in "${LOCKS[@]}"; do
    exec 9>"$l"
    if flock -n 9; then "$@"; exit $?; fi
    exec 9>&-
  done
  sleep 2
done
