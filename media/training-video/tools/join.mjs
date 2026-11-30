// Usage: node tools/join.mjs [out.mp4]
// Joins OUT/chapters/<id>.mp4 in chapters.json order (stream copy: all
// chapters are encoded with the same parameters) and merges the .srt files
// with each chapter's start offset.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { OUT, ROOT } from "../lib/config.mjs";

const out = process.argv[2] ?? path.join(OUT, "MubinFlow-training-guide.mp4");
const meta = JSON.parse(fs.readFileSync(path.join(ROOT, "chapters.json"), "utf8"));
const dur = (f) => Number(spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f], { encoding: "utf8" }).stdout);
const list = [], srt = [], marks = [];
let off = 0, n = 0;
const toS = (t) => { const [h, m, r] = t.split(":"); const [s, ms] = r.split(","); return +h * 3600 + +m * 60 + +s + +ms / 1000; };
const fmt = (s) => { const ms = Math.round(s * 1000), p = (v, k = 2) => String(v).padStart(k, "0");
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`; };
for (const c of meta.chapters) {
  const mp4 = path.join(OUT, "chapters", `${c.id}.mp4`);
  if (!fs.existsSync(mp4)) { console.error(`missing ${mp4}`); process.exit(1); }
  list.push(`file '${mp4}'`);
  marks.push(`${fmt(off).slice(3, 8)} ${c.title}`);
  const s = fs.readFileSync(path.join(OUT, "chapters", `${c.id}.srt`), "utf8").trim().split(/\n\n+/);
  for (const cue of s) {
    const [, tt, ...txt] = cue.split("\n");
    const [a, e] = tt.split(" --> ");
    srt.push(`${++n}\n${fmt(toS(a) + off)} --> ${fmt(toS(e) + off)}\n${txt.join("\n")}\n`);
  }
  off += dur(mp4);
}
const listFile = path.join(OUT, "chapters", "list.txt");
fs.writeFileSync(listFile, list.join("\n"));
const r = spawnSync("ffmpeg", ["-y", "-hide_banner", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", listFile, "-c", "copy", "-movflags", "+faststart", out], { stdio: "inherit" });
if (r.status !== 0) process.exit(1);
fs.writeFileSync(out.replace(/\.mp4$/, ".srt"), srt.join("\n"));
fs.writeFileSync(out.replace(/\.mp4$/, ".chapters.txt"), marks.join("\n") + "\n");
console.log(`${out}: ${(off / 60).toFixed(2)} min, ${n} caption cues`);
