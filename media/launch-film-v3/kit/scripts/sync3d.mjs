// Bring the Blender output into the kit: PNG frames to public/3d/<seq>/, corner and node tables to src/master90/data/,
// and data/have.json = which frames of each sequence exist (the compositions snap to the nearest one).
//   node scripts/sync3d.mjs [srcDir]     default /tmp/claude-0/media/master90/3d
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const KIT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = process.argv[2] ?? "/tmp/claude-0/media/master90/3d";
const DATA = path.join(KIT, "src/master90/data");
const have = {};
for (const seq of ["a", "b", "c", "d"]) {
  const dir = path.join(SRC, seq); if (!fs.existsSync(dir)) continue;
  const out = path.join(KIT, "public/3d", seq); fs.mkdirSync(out, { recursive: true });
  for (const f of fs.readdirSync(dir)) {
    const m = f.match(/^(.+)_(\d{4})\.png$/);
    if (m) { fs.copyFileSync(path.join(dir, f), path.join(out, f)); (have[m[1]] ??= []).push(Number(m[2])); }
    else if (f.endsWith(".json")) fs.copyFileSync(path.join(dir, f), path.join(DATA, f));
  }
}
for (const k of Object.keys(have)) have[k].sort((x, y) => x - y);
fs.writeFileSync(path.join(DATA, "have.json"), JSON.stringify(have, null, 1));
console.log(Object.entries(have).map(([k, v]) => `${k}: ${v.length} frames`).join(" | "), "| json:", fs.readdirSync(DATA).join(" "));
