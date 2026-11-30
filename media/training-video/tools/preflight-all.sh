#!/bin/bash
# Fast locator check of every chapter against the running preview (no capture).
# Prints every step whose locators fail. One browser at a time, niced.
cd "$(dirname "$0")/.."
for id in $(node -e 'console.log(JSON.parse(require("fs").readFileSync("chapters.json")).chapters.map(c=>c.id).join(" "))'); do
  flock /tmp/claude-0/media.lock nice -n 19 node tools/walk.mjs "$id" preflight
done
