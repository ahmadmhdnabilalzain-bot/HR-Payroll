// One still per shot of the 90-second master (src/master90/shots.ts), 1280x720, taken at 72 % of the shot.
//   node scripts/stills90.mjs [outDir] [n,n,...]     (1-based shot numbers; default all). Run under nice.
// Names: NN-<scene>-<slug>.png. Also writes stills.json (start, length, spoken words, on-screen copy) for the contact sheet.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "esbuild";
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const KIT = path.resolve(HERE, "..");
const OUT = process.argv[2] && process.argv[2] !== "-" ? process.argv[2] : path.resolve(KIT, "..", "stills", "master90");
const only = process.argv[3] ? process.argv[3].split(",").map(Number) : null;
fs.mkdirSync(OUT, { recursive: true });

const tmp = path.join(os.tmpdir(), "shots90-" + process.pid + ".mjs");
await build({ entryPoints: [path.join(KIT, "src/master90/shots.ts")], outfile: tmp, bundle: true, format: "esm", platform: "node", logLevel: "error", loader: { ".json": "json" } });
const { SHOTS } = await import(pathToFileURL(tmp).href);
fs.unlinkSync(tmp);
const vo = JSON.parse(fs.readFileSync(path.join(KIT, "src/master90/vo.json"), "utf8"));
const FPS = vo.fps, TOTAL = vo.totalFrames;
const sec = (a) => (typeof a === "number" ? a : vo.lines.find((x) => x.id === a[0]).words[a[1]].s + (a[2] ?? 0));
const starts = SHOTS.map((s) => Math.round(sec(s.at) * FPS));
const words = vo.lines.flatMap((l) => l.words);
const jobs = SHOTS.map((s, i) => {
  const end = i + 1 < SHOTS.length ? starts[i + 1] : TOTAL;
  const len = end - starts[i];
  const frame = starts[i] + Math.min(len - 1, Math.round(len * (s.stillAt ?? 0.72)));
  const say = words.filter((w) => w.s >= starts[i] / FPS - 0.03 && w.s < end / FPS - 0.03).map((w) => w.w).join(" ");
  const nn = String(i + 1).padStart(2, "0");
  return { name: `${nn}-${String(s.scene).padStart(2, "0")}-${s.slug}.png`, nn: i + 1, scene: s.scene, slug: s.slug, kind: s.k, frame, start: starts[i] / FPS, len: len / FPS, say, copy: s.copy ?? "" };
});
const bad = jobs.filter((j) => j.len < 1.0);
if (bad.length) console.log("SHORT SHOTS (<1.0 s):", bad.map((j) => `${j.nn} ${j.slug} ${j.len.toFixed(2)}`).join("; "));
const serveUrl = await bundle({ entryPoint: path.join(KIT, "src", "index.ts"), publicDir: path.join(KIT, "public") });
const browserExecutable = "/usr/bin/google-chrome";
const comp = await selectComposition({ serveUrl, id: "Master90", browserExecutable, logLevel: "error" });
for (const j of jobs) {
  if (only && !only.includes(j.nn)) continue;
  if (process.env.SKIP3D && (j.kind === "3d" || j.kind === "pin")) continue;
  await renderStill({ composition: comp, serveUrl, output: path.join(OUT, j.name), frame: j.frame, scale: 2 / 3, imageFormat: "png", browserExecutable, logLevel: "error", timeoutInMilliseconds: 120000 });
  console.log("still", j.name, "frame", j.frame, j.len.toFixed(2) + "s");
}
if (!only) fs.writeFileSync(path.join(OUT, "stills.json"), JSON.stringify(jobs, null, 1));
console.log("shots", jobs.length, "min", Math.min(...jobs.map((j) => j.len)).toFixed(2), "max", Math.max(...jobs.map((j) => j.len)).toFixed(2));
