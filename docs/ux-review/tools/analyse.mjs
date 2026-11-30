// Summarises a shoot.mjs metrics JSON: node analyse.mjs file.json
import { readFileSync } from "node:fs";
const rows = JSON.parse(readFileSync(process.argv[2], "utf8"))
  .filter((r) => !r.error);
const mod = (r) => r.route.replace(/^#\/?/, "").split("/")[0] || "home";
const tally = (key, top = 12) => {
  const t = {};
  for (const r of rows) {
    const v = key(r);
    if (v === null || v === undefined) continue;
    (t[v] ??= []).push(r.route);
  }
  return Object.entries(t).sort((a, b) => b[1].length - a[1].length)
    .slice(0, top).map(([k, v]) => `${v.length}x ${k}  e.g. ${v[0]}`);
};
const p = (t, a) => console.log(`\n## ${t}\n` + a.join("\n"));
console.log(`routes: ${rows.length}`);
p("h1 count != 1", rows.filter((r) => r.h1count !== 1)
  .map((r) => `${r.route} h1x${r.h1count}`).slice(0, 40));
p("h1 style (size/weight/lh)", tally((r) => r.h1 &&
  `${r.h1.fontSize}/${r.h1.fontWeight}/${r.h1.lineHeight}`));
p("h1 top px", tally((r) => r.h1top, 20));
p("h1 left px", tally((r) => r.h1left, 12));
p("main padding (top/left) + width", tally((r) => r.mainPad &&
  `${r.mainPad.paddingTop}/${r.mainPad.paddingLeft} w${r.mainW}`));
p("th style", tally((r) => r.th && `${r.th.fontSize}/${r.th.fontWeight}/` +
  `${r.th.textTransform}/pad ${r.th.paddingTop} ${r.th.paddingLeft}/bg ` +
  `${r.th.backgroundColor}/${r.th.color}`, 20));
p("td style", tally((r) => r.td && `${r.td.fontSize}/pad ` +
  `${r.td.paddingTop} ${r.td.paddingLeft}`, 14));
p("first button", tally((r) => r.btn && `${r.btn.height}/` +
  `${r.btn.fontSize}/${r.btn.fontWeight}/r${r.btn.borderRadius}`, 16));
const agg = (k) => {
  const t = {};
  for (const r of rows) for (const [v, n] of Object.entries(r[k] ?? {})) {
    (t[v] ??= { n: 0, mods: new Set() }).n += n;
    t[v].mods.add(mod(r));
  }
  return Object.entries(t).sort((a, b) => b[1].n - a[1].n).slice(0, 14)
    .map(([k2, v]) => `${v.n}x ${k2} in ${v.mods.size} modules`);
};
p("card-like radii", agg("radii"));
p("card-like padding (top left)", agg("pads"));
p("fonts used (px: count)", [JSON.stringify(rows.reduce((t, r) => {
  for (const [k, v] of Object.entries(r.fonts ?? {})) t[k] = (t[k] || 0) + v;
  return t;
}, {}))]);
p("off-token fonts", rows.filter((r) => r.badFonts?.length).map((r) =>
  `${r.route}: ` + r.badFonts.map((b) => `${b.px}px ${b.el} "${b.text}"`)
    .slice(0, 3).join("; ")).slice(0, 60));
p("page wider than viewport", rows.filter((r) => r.docOverflow > 2)
  .sort((a, b) => b.docOverflow - a.docOverflow).map((r) =>
    `${r.route} +${r.docOverflow}px ${(r.wide ?? []).map((w) => w.el)
      .slice(0, 2).join(",")}`).slice(0, 60));
p("elements past the edge (no scroller parent)", rows.filter((r) =>
  r.wide?.length && !(r.docOverflow > 2)).map((r) => `${r.route} ` +
  r.wide.map((w) => `${w.el}@${w.right}`).slice(0, 2).join(",")).slice(0, 30));
p("sideways scrollers", tally((r) => r.scrollers?.length ?
  r.scrollers.map((s) => s.el.split(".")[0] + "." +
    (s.el.split(".")[1] ?? "").replace(/_[a-z0-9]+_\d+$/, "")).join("+")
  : null, 14));
const sc = rows.flatMap((r) => (r.scrollers ?? []).map((s) => ({
  route: r.route, ...s }))).sort((a, b) => b.scroll - a.scroll);
p("widest scrollers", sc.slice(0, 15).map((s) =>
  `${s.route} ${s.el} ${s.scroll}/${s.client}`));
p("tap targets <44: worst routes", [...rows].sort((a, b) =>
  b.smallTaps - a.smallTaps).slice(0, 25).map((r) =>
  `${r.route} ${r.smallTaps}/${r.taps}`));
const st = {};
for (const r of rows) for (const s of r.smallSample ?? []) {
  const k = s.el.replace(/_[a-z0-9]+_\d+/g, "") + ` ${s.w}x${s.h}`;
  (st[k] ??= { n: 0, t: s.text, r: r.route }).n++;
}
p("tap targets <44: commonest elements (from 10-per-page samples)",
  Object.entries(st).sort((a, b) => b[1].n - a[1].n).slice(0, 30)
    .map(([k, v]) => `${v.n}x ${k} "${v.t}" e.g. ${v.r}`));
const tot = rows.reduce((t, r) => t + r.smallTaps, 0);
const all = rows.reduce((t, r) => t + r.taps, 0);
console.log(`\nsmall taps total ${tot} of ${all} (${Math.round(100 * tot /
  all)}%); routes with any: ${rows.filter((r) => r.smallTaps).length}`);
p("thin pages (<250 chars)", rows.filter((r) => r.chars < 250).map((r) =>
  `${r.route} ${r.chars}ch "${r.title}"`).slice(0, 40));
p("longest pages", [...rows].sort((a, b) => b.pageH - a.pageH).slice(0, 12)
  .map((r) => `${r.route} ${r.pageH}px`));
p("empty-state wording", tally((r) => r.empty, 25));
