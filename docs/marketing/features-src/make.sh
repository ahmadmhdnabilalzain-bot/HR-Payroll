#!/usr/bin/env bash
# Build docs/marketing/MubinFlow-Feature-Catalogue.pdf from docs/marketing/features-src/manifest.txt.
# Run from the repository root. Passes repeat until the contents page numbers are stable.
set -euo pipefail
D=docs/marketing/features-src
B=$D/build
mkdir -p "$B" /tmp/claude-0/media
rm -f "$B/pages.json"
for pass in 1 2 3; do
  python3 $D/build.py > "$B/build.log"
  flock /tmp/claude-0/heavy.lock nice -n 19 node $D/render.mjs "$PWD/$B/features.html" "$PWD/$B/features.pdf"
  out=$(python3 $D/pages.py "$B/features.pdf")
  echo "$out"
  echo "$out" | grep -q STABLE && break
done
cp "$B/features.pdf" docs/marketing/MubinFlow-Feature-Catalogue.pdf
cp "$B/features.pdf" /tmp/claude-0/media/MubinFlow-Feature-Catalogue.pdf
echo "written docs/marketing/MubinFlow-Feature-Catalogue.pdf"
