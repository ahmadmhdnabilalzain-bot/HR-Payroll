// Merges findings/*.md tables into one ranked table (stdout, markdown).
import { readFileSync, readdirSync, existsSync } from "node:fs";
const PRE = { shell: "NAV", hrpay: "HRP", finance: "FIN", crm: "CRM",
  purchase: "PUR", hiring: "HIR", insights: "INS", motion: "MOT", lead: "SYS" };
const ORDER = { A: 0, B: 1, C: 2 }, EFF = { S: 0, M: 1, L: 2 };
// Demo path areas first inside each severity band.
const AREA = ["shell", "hrpay", "finance", "crm", "purchase", "hiring",
  "insights", "motion", "lead"];
const rows = [];
for (const f of readdirSync("findings")) {
  const area = f.replace(".md", "");
  if (!PRE[area]) continue;
  for (const line of readFileSync("findings/" + f, "utf8").split("\n")) {
    if (!/^\|\s*[A-Z]{1,3}-?\d+[a-z]?\s*\|/.test(line)) continue;
    const c = line.split(/(?<!\\)\|/).slice(1, -1).map((s) => s.trim());
    if (c.length < 10) continue;
    const [id, sev, eff, route, role, vp, shot, wrong, fix, ...file] = c;
    const s = sev.replace(/[^ABC]/g, "")[0] ?? "C";
    const e = eff.replace(/[^SML]/g, "")[0] ?? "M";
    const prefix = area === "hrpay" ? "shots/hrpay/"
      : area === "shell" ? "shots/shell/" : null;
    let sh = shot.replace(/docs\/ux-review\//g, "");
    if (prefix) sh = sh.replace(/`([^`/]+\.jpg)`/g, "`" + prefix + "$1`");
    sh = sh.replace(/`(?!shots\/)([^`]*\.jpg)`/g, (m, p) =>
      existsSync(`shots/${area}/${p.replace(/^.*\//, "")}`)
        ? "`shots/" + area + "/" + p.replace(/^.*\//, "") + "`" : m);
    const keep = area === "purchase" && /^[SX]/.test(id);
    rows.push({ id: keep ? `PUR-${id}` : `${PRE[area]}-${id
      .replace(/^[A-Z]+-?/, "").padStart(2, "0")}`, s, e, route, role, vp, sh, wrong, fix,
      file: file.join(" | "), area });
  }
}
rows.sort((a, b) => ORDER[a.s] - ORDER[b.s] || EFF[a.e] - EFF[b.e] ||
  AREA.indexOf(a.area) - AREA.indexOf(b.area) || a.id.localeCompare(b.id));
const count = (k, v) => rows.filter((r) => r[k] === v).length;
console.log(`${rows.length} findings: ${count("s", "A")} A, ` +
  `${count("s", "B")} B, ${count("s", "C")} C. Sorted by severity, then ` +
  "effort (small first), then area.\n");
console.log("| # | id | sev | effort | route | role | viewport | " +
  "screenshot | what is wrong | the exact fix | likely file |");
console.log("|---|---|---|---|---|---|---|---|---|---|---|");
rows.forEach((r, i) => console.log(`| ${i + 1} | ${r.id} | ${r.s} | ` +
  `${r.e} | ${r.route} | ${r.role} | ${r.vp} | ${r.sh} | ${r.wrong} | ` +
  `${r.fix} | ${r.file} |`));
