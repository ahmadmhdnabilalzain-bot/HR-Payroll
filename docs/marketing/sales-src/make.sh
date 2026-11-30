#!/usr/bin/env bash
# Build the three sales sheets. Run from the repository root.
set -euo pipefail
python3 docs/marketing/sales-src/build_sales.py
python3 docs/marketing/sales-src/build_wycd.py
PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers nice -n 19 node docs/marketing/sales-src/render.cjs
