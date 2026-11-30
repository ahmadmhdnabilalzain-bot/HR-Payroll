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
const CUTS = JSON.parse(fs.readFileSync(path.join(KIT, "src", "film", "cuts.json"), "utf8"));
const line = (id) => vo.lines.find((l) => l.id === id);
const total = Math.round(vo.total * FPS);
const starts = ORDER.map((s, i) => (i === 0 ? 0 : Math.round(CUTS[s.id].start * FPS)));

const serveUrl = await bundle({ entryPoint: path.join(KIT, "src", "index.ts"), publicDir: path.join(KIT, "public") });
const browserExecutable = "/usr/bin/google-chrome";
const comp = await selectComposition({ serveUrl, id: "Film", browserExecutable, logLevel: "error" });
const jobs = [];
ORDER.forEach((s, i) => {
  if (only && !only.includes(s.id)) return;
  const from = starts[i];
  const end = i + 1 < ORDER.length ? starts[i + 1] : total;
  const nn = String(i + 1).padStart(2, "0");
  if (s.reps) {
    s.reps.forEach((r, k) => {
      const frame = typeof r === "number" ? Math.round(r * FPS) : Math.round(line(r).end * FPS) - 20;
      jobs.push({ name: `${nn}-${s.id}-s${k + 1}.png`, frame, scene: s.id, nn, from, shot: k + 1 });
    });
  } else {
    const cuts = i === 0 ? [] : CUTS[s.id].cuts.map((c) => Math.round(c * FPS));
    const bounds = [from + OVERLAP, ...cuts, end];
    for (let k = 0; k < bounds.length - 1; k++) {
      const frame = Math.round(bounds[k] + 0.6 * (bounds[k + 1] - bounds[k]));
      jobs.push({ name: bounds.length > 2 ? `${nn}-${s.id}-s${k + 1}.png` : `${nn}-${s.id}.png`, frame, scene: s.id, nn, from, shot: k + 1 });
    }
  }
  if (s.big) jobs.push({ name: `${nn}-${s.id}-transition.png`, frame: Math.max(0, from - OVERLAP + 5), scene: s.id, nn, from, tr: true });
});
for (const j of jobs) {
  await renderStill({ composition: comp, serveUrl, output: path.join(OUT, j.name), frame: j.frame, scale: 2 / 3, imageFormat: "png", browserExecutable, logLevel: "error", timeoutInMilliseconds: 120000 });
  console.log("still", j.name, "frame", j.frame);
}
if (!only) fs.writeFileSync(path.join(OUT, "stills.json"), JSON.stringify(jobs, null, 1));
