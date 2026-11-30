// Usage: node tools/walk.mjs <chapter-id> <preflight|record>
//   preflight: fast, no capture, prints every step whose locators fail
//   record:    paced walk, CDP screencast, steps.json with timestamps
// Run heavy jobs as:  flock /tmp/claude-0/media.lock nice -n 19 node tools/walk.mjs home record
import fs from "node:fs";
import path from "node:path";
import { chapterDir } from "../lib/config.mjs";
import { Walker } from "../lib/harness.mjs";

const [id, mode = "preflight"] = process.argv.slice(2);
if (!id) { console.error("chapter id needed"); process.exit(2); }
const chapter = (await import(`../chapters/${id}.mjs`)).default;
const dir = chapterDir(id);
fs.mkdirSync(dir, { recursive: true });
const record = mode === "record";
let durations = {};
if (record) {
  const f = path.join(dir, "vo", "durations.json");
  if (!fs.existsSync(f)) { console.error(`no voiceover yet: run tools/tts.py first (${f})`); process.exit(2); }
  durations = JSON.parse(fs.readFileSync(f, "utf8"));
}
const t0 = Date.now();
const w = new Walker({ id, record, dir, durations, role: chapter.role ?? null,
  viewport: chapter.viewport ? { width: chapter.viewport[0], height: chapter.viewport[1] } : undefined });
const out = await w.run(chapter);
const secs = ((Date.now() - t0) / 1000).toFixed(1);
let bad = 0;
for (const s of out.steps) {
  for (const p of s.problems) { bad++; console.log(`  FAIL ${id}/${s.id}: ${p.act} -> ${p.msg}`); }
  if (s.overran) console.log(`  OVERRAN ${id}/${s.id}: actions ran ${s.overran}s longer than the voiceover`);
}
for (const p of out.problems) { bad++; console.log(`  PAGE ${p.kind}: ${p.msg}`); }
console.log(`${id} ${mode}: ${out.steps.length} steps, ${bad} problems, ${secs}s wall` +
  (record ? `, video ${out.duration.toFixed(1)}s, ${w.frames.length} frames` : ""));
