// Usage: node tools/make-script.mjs
// Writes script.md from chapters.json and chapters/*.mjs, so the readable
// training script and the recorded narration can never differ.
import fs from "node:fs";
import path from "node:path";
import { ROOT } from "../lib/config.mjs";

const meta = JSON.parse(fs.readFileSync(path.join(ROOT, "chapters.json"), "utf8"));
const head = fs.readFileSync(path.join(ROOT, "script.head.md"), "utf8");
const out = [head.trimEnd(), "", "## Chapter list", "",
  "| # | Chapter | Who | Target |", "|---|---|---|---|"];
const mm = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const chapters = [];
for (const c of meta.chapters) chapters.push([c, (await import(`../chapters/${c.id}.mjs`)).default]);
for (const [c, ch] of chapters) out.push(`| ${c.n} | ${c.title} | ${ch.doc.who.split(".")[0]} | ${mm(c.target)} |`);
out.push("", `Total target ${mm(meta.chapters.reduce((n, c) => n + c.target, 0))}.`, "");
for (const [c, ch] of chapters) {
  out.push(`## ${c.n}. ${c.title}`, "", `Target ${mm(c.target)}. Signed in as: ${ch.role ?? "nobody (sign-in page)"}. Start: \`${ch.start}\`${ch.viewport ? `, phone viewport ${ch.viewport.join("x")}` : ""}.`, "",
    `**Goal.** ${ch.doc.goal}`, "", `**Who.** ${ch.doc.who}`, "", "**What to expect**", "", ...ch.doc.expect.map((x) => `- ${x}`), "");
  if (ch.doc.avoid.length) out.push("**What to avoid**", "", ...ch.doc.avoid.map((x) => `- ${x}`), "");
  out.push("**Script**", "", "| Step | Narration | On-screen callout | Screen action |", "|---|---|---|---|");
  ch.steps.forEach((s, i) => {
    const acts = (s.acts ?? []).filter((a) => a[0] !== "hold" && a[0] !== "wait" && a[0] !== "fn")
      .map((a) => `${a[0]} ${a.slice(1).filter((x) => typeof x === "string").join(" / ")}`.replace(/\|/g, "/")).join("; ");
    out.push(`| ${i + 1} ${s.id} | ${s.say.replace(/\|/g, "/")} | ${s.callout ?? ""} | ${acts}${s.zoom ? `; zoom ${Array.isArray(s.zoom) ? s.zoom.join(" + ") : s.zoom}` : ""} |`.replace(/\|\s*\|/g, "| |"));
  });
  out.push("");
}
fs.writeFileSync(path.join(ROOT, "script.md"), out.join("\n"));
console.log(`script.md: ${chapters.length} chapters, ${out.length} lines`);
