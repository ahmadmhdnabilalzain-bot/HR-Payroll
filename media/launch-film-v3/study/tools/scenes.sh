#!/bin/bash
for f in oracle sap odoo; do
 for t in 0.1 0.2 0.3 0.4 0.5; do
  n=$(nice -n 15 ffmpeg -v info -i /tmp/claude-0/media/refs/$f.mp4 -vf "select='gt(scene,$t)',showinfo" -an -f null - 2>&1 | grep -c "pts_time")
  echo "$f scene>$t: $n"
 done
done
