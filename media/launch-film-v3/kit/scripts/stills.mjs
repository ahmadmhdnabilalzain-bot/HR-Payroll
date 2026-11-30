// One still per scene (representative frame) plus a second still for scenes whose intro is a big transition.
// 1280x720 (scale 2/3). One browser, one frame at a time (no concurrency). Run under nice.
//   node scripts/stills.mjs [outDir] [sceneId,sceneId]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const KIT = path.resolve(HERE, "..");
const OUT = process.argv[2] ?? path.resolve(KIT, "..", "stills");
const only = process.argv[3] ? process.argv[3].split(",") : null;
fs.mkdirSync(OUT, { recursive: true });

const vo = JSON.parse(fs.readFileSync(path.join(KIT, "src", "film", "vo.json"), "utf8"));
const FPS = 30, LEAD = 0.6, OVERLAP = 10;
const ORDER = JSON.parse(fs.readFileSync(path.join(KIT, "src", "film", "order.json"), "utf8"));
const first = {};
for (const l of vo.lines) if (first[l.scene] === undefined) first[l.scene] = l.start;
const starts = ORDER.map((s, i) => (i === 0 ? 0 : Math.round((first[s.id] - LEAD) * FPS)));
const total = Math.round(vo.total * FPS);

const serveUrl = await bundle({ entryPoint: path.join(KIT, "src", "index.ts"), publicDir: path.join(KIT, "public") });
const browserExecutable = "/usr/bin/google-chrome";
const comp = await selectComposition({ serveUrl, id: "Film", browserExecutable, logLevel: "error" });
const jobs = [];
ORDER.forEach((s, i) => {
  if (only && !only.includes(s.id)) return;
  const from = starts[i];
  const dur = (i + 1 < ORDER.length ? starts[i + 1] : total) - from;
  const nn = String(i + 1).padStart(2, "0");
  const rep = s.rep !== undefined ? from + s.rep : from + Math.min(Math.round(dur * 0.6), dur - 2);
  jobs.push({ name: `${nn}-${s.id}.png`, frame: rep, scene: s.id, from, dur, nn });
  if (s.big) jobs.push({ name: `${nn}-${s.id}-transition.png`, frame: Math.max(0, from - OVERLAP + 6), scene: s.id, from, dur, nn, tr: true });
});
for (const j of jobs) {
  await renderStill({ composition: comp, serveUrl, output: path.join(OUT, j.name), frame: j.frame, scale: 2 / 3, imageFormat: "png", browserExecutable, logLevel: "error", timeoutInMilliseconds: 120000 });
  console.log("still", j.name, "frame", j.frame);
}
fs.writeFileSync(path.join(OUT, "stills.json"), JSON.stringify(jobs, null, 1));
