// Usage: node tools/dump-steps.mjs <chapter-id>...   (or "all")
// Writes WORK/<id>/steps-in.json: the spoken text of each step, for tts.py.
import fs from "node:fs";
import path from "node:path";
import { ROOT, chapterDir } from "../lib/config.mjs";

let ids = process.argv.slice(2);
if (ids.length === 0 || ids[0] === "all") {
  ids = JSON.parse(fs.readFileSync(path.join(ROOT, "chapters.json"), "utf8")).chapters.map((c) => c.id);
}
for (const id of ids) {
  const ch = (await import(`../chapters/${id}.mjs`)).default;
  const dir = chapterDir(id);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "steps-in.json"),
    JSON.stringify(ch.steps.map((s) => ({ id: s.id, say: s.say })), null, 1));
  console.log(`${id}: ${ch.steps.length} steps, ${ch.steps.reduce((n, s) => n + s.say.split(/\s+/).length, 0)} words`);
}
