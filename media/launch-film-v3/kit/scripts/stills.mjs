// One still per shot (shot list: src/film/shotlist.ts), 1280x720, at 68 % of the shot. One browser, one frame at a time. Run under nice.
//   node scripts/stills.mjs [outDir] [i,j,k]     (indices are 1-based shot numbers; default all)
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "esbuild";
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const KIT = path.resolve(HERE, "..");
const OUT = process.argv[2] ?? path.resolve(KIT, "..", "stills");
const only = process.argv[3] ? process.argv[3].split(",").map(Number) : null;
fs.mkdirSync(OUT, { recursive: true });

const tmp = path.join(os.tmpdir(), "shotlist-" + process.pid + ".mjs");
await build({ entryPoints: [path.join(KIT, "src/film/shotlist.ts")], outfile: tmp, bundle: true, format: "esm", platform: "node", logLevel: "error" });
const { SHOTS } = await import(pathToFileURL(tmp).href);
fs.unlinkSync(tmp);
const vo = JSON.parse(fs.readFileSync(path.join(KIT, "src/film/vo.json"), "utf8"));
const FPS = 30;
const total = Math.round(vo.total * FPS);
const atSec = (a) => {
  if (typeof a === "number") return a;
  const l = vo.lines.find((x) => x.id === a[0]);
  return l.words[Math.min(a[1], l.words.length - 1)].s + (a[2] ?? -0.12);
};
const starts = SHOTS.map((s) => Math.round(atSec(s.at) * FPS));
const words = vo.lines.flatMap((l) => l.words);
const jobs = SHOTS.map((s, i) => {
  const len = (i + 1 < SHOTS.length ? starts[i + 1] : total) - starts[i];
  const frame = starts[i] + Math.min(len - 1, Math.round(len * 0.68));
  const say = words.filter((w) => w.s >= starts[i] / FPS - 0.02 && w.s < (i + 1 < SHOTS.length ? starts[i + 1] : total) / FPS - 0.02).map((w) => w.w).join(" ");
  const nn = String(i + 1).padStart(2, "0");
  const scene = s.kick ?? (s.k === "card" ? "card" : s.k);
  return { name: `${nn}-${s.k}.png`, nn: i + 1, frame, start: starts[i] / FPS, len: len / FPS, say, scene, kind: s.k };
});
const serveUrl = await bundle({ entryPoint: path.join(KIT, "src", "index.ts"), publicDir: path.join(KIT, "public") });
const browserExecutable = "/usr/bin/google-chrome";
const comp = await selectComposition({ serveUrl, id: "Film", browserExecutable, logLevel: "error" });
for (const j of jobs) {
  if (only && !only.includes(j.nn)) continue;
  await renderStill({ composition: comp, serveUrl, output: path.join(OUT, j.name), frame: j.frame, scale: 2 / 3, imageFormat: "png", browserExecutable, logLevel: "error", timeoutInMilliseconds: 120000 });
  console.log("still", j.name, "frame", j.frame);
}
if (!only) fs.writeFileSync(path.join(OUT, "stills.json"), JSON.stringify(jobs, null, 1));
console.log("shots", jobs.length, "min len", Math.min(...jobs.map((j) => j.len)).toFixed(2), "max len", Math.max(...jobs.map((j) => j.len)).toFixed(2));
