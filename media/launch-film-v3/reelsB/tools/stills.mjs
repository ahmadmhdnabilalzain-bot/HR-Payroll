// Stills of a reel: node reelsB/tools/stills.mjs <RB-ReelN> <outdir> <frame,frame,...> [scale]   (run from media/launch-film-v3)
import path from "node:path"; import fs from "node:fs"; import { createRequire } from "node:module";
const KIT = path.resolve("kit"); const req = createRequire(path.join(KIT, "package.json"));
const { bundle } = req("@remotion/bundler"); const { renderStill, selectComposition } = req("@remotion/renderer");
const [comp, out, frames, scale] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const serveUrl = await bundle({ entryPoint: path.join(KIT, "src", "index.ts"), publicDir: path.join(KIT, "public") });
const composition = await selectComposition({ serveUrl, id: comp, browserExecutable: "/usr/bin/google-chrome" });
for (const f of frames.split(",").map(Number)) {
  await renderStill({ composition, serveUrl, frame: f, output: path.join(out, `f${String(f).padStart(4, "0")}.jpg`), imageFormat: "jpeg", jpegQuality: 88, scale: Number(scale ?? 0.5), browserExecutable: "/usr/bin/google-chrome", timeoutInMilliseconds: 240000 });
}
console.log("done", comp);
