#!/usr/bin/env bash
# Build docs/marketing/MubinFlow-Features.pdf. Run from the repository root.
# Two passes so the contents page numbers match the rendered pages.
set -euo pipefail
B=docs/marketing/src/build
mkdir -p "$B"
rm -f "$B/pages.json"
for pass in 1 2 3; do
  python3 docs/marketing/src/build.py > "$B/build.log"
  flock /tmp/claude-0/media.lock nice -n 19 node docs/marketing/src/render.mjs "$PWD/$B/guide.html" "$PWD/$B/guide.pdf"
  out=$(python3 docs/marketing/src/pages.py "$B/guide.pdf")
  echo "$out"
  echo "$out" | grep -q STABLE && break
done
cp "$B/guide.pdf" docs/marketing/MubinFlow-Features.pdf
echo "written docs/marketing/MubinFlow-Features.pdf"
