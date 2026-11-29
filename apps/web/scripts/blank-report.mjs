/**
 * Turns the blank-page walk's JSON (BLANK_OUT, see
 * e2e/blank-pages.spec.ts) into a plain summary, grouped by module:
 *
 *   node scripts/blank-report.mjs <dir>
 *
 * The rule for "bare" lives in e2e/blank-probe.ts (isBare) and arrives
 * here as `v.bare`. "thin": a list holds one or two rows; "section": a
 * full page with an empty-state line in it; "zero": a figure reads zero.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const dir = process.argv[2];
if (dir === undefined) throw new Error("usage: blank-report.mjs <dir>");

const moduleOf = (h) => {
  const p = h.replace(/^#\//, "").split(/[/\s]/);
  return p[0] === "" ? "home" : p[0];
};

const found = new Map();
const add = (kind, seat, key, s) => {
  const k = `${kind}|${key}`;
  const e = found.get(k) ?? { kind, key, seats: [], note: "" };
  e.seats.push(seat);
  e.note = `rows ${s.rows}, chars ${s.chars}`
    + (s.empties[0] ? `, says "${s.empties[0].slice(0, 60)}"` : "");
  found.set(k, e);
};

const bells = {};
const wrong = [];
for (const f of readdirSync(dir).filter((x) => x.endsWith(".json"))) {
  const name = f.replace(".json", "");
  const data = JSON.parse(readFileSync(join(dir, f), "utf8"));
  if (name.endsWith(".bell")) { bells[name.replace(".bell", "")] = data;
    continue; }
  if (name.endsWith(".wrong")) { for (const w of data) wrong.push(w);
    continue; }
  for (const v of data) {
    const seat = name.startsWith("profiles") ? "hr (profiles)"
      : name.split("~")[0];
    const isBare = v.bare.includes(v.hash);
    if (isBare) add("bare", seat, v.hash, v.base);
    else if (v.base.rows > 0 && v.base.rows < 3 && v.base.charts === 0) {
      add("thin", seat, v.hash, v.base);
    } else if (v.base.empties.length > 0) {
      add("section", seat, v.hash, v.base);
    }
    if (v.base.zeros > 0) add("zero", seat, v.hash, v.base);
    for (const c of v.chips) {
      if (v.bare.includes(`${v.hash} [${c.chip}]`)) {
        add("bare-chip", seat, `${v.hash} [${c.chip}]`, c);
      }
    }
  }
}
const out = [];
const by = new Map();
for (const e of found.values()) {
  const m = moduleOf(e.key);
  by.set(m, [...(by.get(m) ?? []), e]);
}
for (const [m, list] of [...by].sort()) {
  out.push(`## ${m}`, "");
  for (const e of list.sort((a, b) => a.key.localeCompare(b.key))) {
    const seats = e.seats.length > 3 && !e.kind.startsWith("bare")
      ? `${e.seats.length} seats`
      : e.seats.join(", ");
    out.push(`- ${e.kind}: \`${e.key}\` (${seats}): ${e.note}`);
  }
  out.push("");
}
out.push("## Bell", "", ...Object.entries(bells).map(([k, n]) =>
  `- ${k}: ${n} items`), "");
out.push("## Profile tabs that opened the wrong tab", "",
  ...wrong.map((w) => `- ${w}`), "");
console.log(out.join("\n"));
