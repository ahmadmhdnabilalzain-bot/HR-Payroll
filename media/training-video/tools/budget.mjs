// Usage: node tools/budget.mjs
// Predicts each chapter's finished length from the measured voiceover
// (durations.json) or, without it, from words / 2.65 per second, and
// fails when the total leaves 10:00 to 15:00.
import fs from "node:fs";
import path from "node:path";
import { GAP, ROOT, chapterDir } from "../lib/config.mjs";

const meta = JSON.parse(fs.readFileSync(path.join(ROOT, "chapters.json"), "utf8"));
let total = 0, target = 0;
console.log("chapter      steps words  voice  predicted  target");
for (const c of meta.chapters) {
  const ch = (await import(`../chapters/${c.id}.mjs`)).default;
  const words = ch.steps.reduce((n, s) => n + s.say.split(/\s+/).length, 0);
  const f = path.join(chapterDir(c.id), "vo", "durations.json");
  const measured = fs.existsSync(f);
  const voice = measured ? Object.values(JSON.parse(fs.readFileSync(f, "utf8"))).reduce((a, b) => a + b, 0) : words / 2.65;
  // each step holds voice + GAP; 1.1 s lead-in and out per chapter
  const pred = voice + ch.steps.length * GAP + 1.1;
  total += pred; target += c.target;
  console.log(`${c.id.padEnd(12)} ${String(ch.steps.length).padStart(4)} ${String(words).padStart(5)} ${voice.toFixed(0).padStart(5)}s ${pred.toFixed(0).padStart(8)}s ${String(c.target).padStart(6)}s${measured ? "" : "  (estimate)"}`);
}
const mm = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
console.log(`TOTAL predicted ${mm(total)}  (targets sum ${mm(target)}; window 10:00 to 15:00)`);
if (total < 600 || total > 900) { console.error("OUTSIDE THE WINDOW"); process.exit(1); }
