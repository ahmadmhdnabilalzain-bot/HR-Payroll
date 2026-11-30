// Test stills of the main film: one per beat (at 70 % of the beat), for MainWide and MainTall.
//   node scripts/stillsmain.mjs [outDir] [n,n,...] [wide|tall|both]
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
import { bundle } from "@remotion/bundler"; import { renderStill, selectComposition } from "@remotion/renderer";
const KIT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = process.argv[2] && process.argv[2] !== "-" ? process.argv[2] : "/tmp/claude-0/media/main210/stills";
const only = process.argv[3] && process.argv[3] !== "-" ? process.argv[3].split(",").map(Number) : null;
const which = process.argv[4] ?? "both";
const at = Number(process.env.AT ?? 0.7);
fs.mkdirSync(OUT, { recursive: true });
const cut = JSON.parse(fs.readFileSync(path.join(KIT, "src/main/data/cutlist.json"), "utf8"));
const have3d = (f) => fs.existsSync(path.join(KIT, "public/3d/main", f));
const serveUrl = await bundle({ entryPoint: path.join(KIT, "src", "index.ts"), publicDir: path.join(KIT, "public") });
const browserExecutable = "/usr/bin/google-chrome";
for (const [id, tag, scale] of [["MainWide", "w", 0.5], ["MainTall", "t", 0.5]]) {
  if (which !== "both" && !id.toLowerCase().includes(which)) continue;
  const comp = await selectComposition({ serveUrl, id, browserExecutable, logLevel: "error", inputProps: { audio: false } });
  for (const b of cut.beats) {
    if (only && !only.includes(b.n)) continue;
    if ((b.n === 7 && !have3d("a.mp4")) || (b.n === 29 && !have3d("c.mp4")) || (b.n === 32 && !have3d("d.mp4"))) continue;
    const frame = Math.round((b.start + b.len * at) * 24);
    await renderStill({ composition: comp, serveUrl, output: path.join(OUT, `${tag}${String(b.n).padStart(2, "0")}.png`), frame, scale, imageFormat: "png", browserExecutable, logLevel: "error", timeoutInMilliseconds: 180000, inputProps: { audio: false } });
  }
  console.log("done", id);
}
