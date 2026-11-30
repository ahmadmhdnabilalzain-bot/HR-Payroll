#!/usr/bin/env bash
# Build docs/marketing/MubinFlow-Comparison-Evidence.pdf (5 pages). Run from the repository root.
# Rows live in compare_rows.py; build_compare.py checks every code path exists, then writes page.html.
set -euo pipefail
python3 docs/marketing/src/build_compare.py
PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers flock /tmp/claude-0/media.lock nice -n 19 node docs/marketing/src/build.cjs
