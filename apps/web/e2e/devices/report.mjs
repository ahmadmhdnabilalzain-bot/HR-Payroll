/**
 * Turns the per-route records into the report: counts of failures per
 * check per device, the worst offenders, the static findings and the
 * routes that could not be measured. Pure functions (unit-tested in
 * scripts/devices.test.mjs).
 */
import { CHECKS } from "./matrix.mjs";

/** The failures of one measured record, as { check, sel, box } rows. */
export function failuresOf(rec) {
  if (rec.status !== "ok") return [];
  const { m } = rec;
  const out = [];
  const add = (check, list) => list.forEach((x) => out.push({ check, ...x }));
  if (m.hscroll.over) {
    add("hscroll", [{ sel: "document", detail:
      `scrollWidth ${m.hscroll.scrollWidth} > ${m.hscroll.innerWidth}` }]);
  }
  add("cutoff", m.cutoff);
  add("tap", m.tap);
  add("inputFont", m.inputFont.map((x) => ({ ...x,
    detail: `${x.px}px` })));
  add("safeArea", m.bars.filter((b) => !b.ok));
  add("console", rec.errors.map((e) => ({ sel: e.slice(0, 100) })));
  add("amounts", m.amounts.map((x) => ({ ...x, detail: x.why })));
  if (rec.lang === "ar") {
    if (m.state.dir !== "rtl") {
      add("rtl", [{ sel: "html", detail: `dir=${m.state.dir}` }]);
    }
    if (m.hscroll.over || m.cutoff.length > 0) {
      add("rtl", [{ sel: "overflow in Arabic" }]);
    }
  }
  return out;
}

const configOf = (r) => `${r.device} ${r.orientation}` +
  (r.lang === "ar" ? " ar" : "");

/** Counts per config: pages that fail and offenders, for each check. */
export function countByConfig(records) {
  const rows = new Map();
  for (const r of records) {
    const key = configOf(r);
    const row = rows.get(key) ?? { config: key, measured: 0, na: 0,
      pages: {}, offenders: {} };
    rows.set(key, row);
    if (r.status !== "ok") {
      row.na++;
      continue;
    }
    row.measured++;
    const counts = {};
    for (const f of failuresOf(r)) counts[f.check] = (counts[f.check] ?? 0) + 1;
    for (const [c, n] of Object.entries(counts)) {
      row.pages[c] = (row.pages[c] ?? 0) + 1;
      row.offenders[c] = (row.offenders[c] ?? 0) + n;
    }
  }
  return [...rows.values()];
}

/**
 * The most repeated offenders: the same check and element, counted per
 * page (config, seat and route), with the routes and seats it hits.
 */
export function worst(records, n = 15) {
  const by = new Map();
  for (const r of records) {
    for (const f of failuresOf(r)) {
      const key = `${f.check}|${f.sel}`;
      const e = by.get(key) ?? { check: f.check, sel: f.sel,
        hits: 0, devices: new Set(), roles: new Set(), routes: new Set(),
        box: f.box, detail: f.detail };
      e.hits++;
      e.devices.add(configOf(r));
      e.roles.add(r.role);
      e.routes.add(r.route);
      by.set(key, e);
    }
  }
  return [...by.values()].sort((a, b) => b.hits - a.hits).slice(0, n)
    .map((e) => ({ ...e, devices: e.devices.size, roles: [...e.roles],
      routes: [...e.routes] }));
}

/** Sideways scrollers that hide controls, by element, for review. */
export function scrollerList(records) {
  const by = new Map();
  for (const r of records.filter((x) => x.status === "ok")) {
    for (const s of r.m.scrollers ?? []) {
      const e = by.get(s.sel) ?? { sel: s.sel, first: s.first, pages: 0,
        configs: new Set(), hidden: 0 };
      e.pages++;
      e.hidden = Math.max(e.hidden, s.hidden);
      e.configs.add(configOf(r));
      by.set(s.sel, e);
    }
  }
  return [...by.values()].sort((a, b) => b.pages - a.pages)
    .map((e) => ({ ...e, configs: [...e.configs] }));
}

/** Routes a seat could not be measured on, with the reason. */
export function notMeasuredList(records) {
  const by = new Map();
  for (const r of records.filter((x) => x.status !== "ok")) {
    const key = `${r.role} ${r.route}: ${r.reason}`;
    by.set(key, (by.get(key) ?? 0) + 1);
  }
  return [...by].map(([k, n]) => `${k} (${n}x)`).sort();
}

const cell = (row, c) => row.pages[c] === undefined ? "0"
  : `${row.pages[c]} (${row.offenders[c]})`;

/** The whole report: { json, markdown }. */
export function buildReport({ records, statics, sameAs, chosen, minutes }) {
  const rows = countByConfig(records);
  const top = worst(records);
  const total = records.reduce((n, r) => n + failuresOf(r).length, 0);
  const bars = new Map();
  for (const r of records.filter((x) => x.status === "ok")) {
    for (const b of r.m.bars) {
      const e = bars.get(b.sel) ?? { sel: b.sel, ok: b.ok, seen: 0 };
      e.seen++;
      bars.set(b.sel, e);
    }
  }
  const palette = {};
  for (const r of records.filter((x) => x.route === "palette")) {
    palette[r.opened] = (palette[r.opened] ?? 0) + 1;
  }
  const blocked = [...new Set(records.filter((r) => r.openNote)
    .map((r) => `${configOf(r)} ${r.role} ${r.route}: ${r.openNote}`))];
  const media = records[0]?.m.media ?? null;
  const hoverNone = [...new Set(records.map((r) =>
    `${r.device}:${String(r.m.media.hoverNone)}`))];
  const json = { totalFailures: total, minutes, chosen, sameAs, rows,
    worst: top, scrollers: scrollerList(records),
    statics: { viewportFit: statics.viewportFit,
      hoverReveals: statics.hover.reveals.length,
      mouseHandlers: statics.hover.handlers.length },
    bars: [...bars.values()], palette, blocked, media, hoverNone,
    notMeasured: notMeasuredList(records),
    records: records.map((r) => ({ device: r.device,
      orientation: r.orientation, lang: r.lang, role: r.role,
      route: r.route, status: r.status, reason: r.reason, shot: r.shot,
      failures: failuresOf(r) })) };
  return { json, markdown: markdown(json, statics, rows, top) };
}

function markdown(j, statics, rows, top) {
  const L = [];
  const head = CHECKS.filter(([id]) => id !== "hover").map(([id]) => id);
  L.push("# Phone device-matrix report", "");
  L.push(`Total failures (offenders): ${j.totalFailures}. Run time: ` +
    `${j.minutes} min. Cells: pages failing (offenders).`, "");
  L.push("## Static checks", "");
  L.push(`- viewport-fit=cover: index.html ${j.statics.viewportFit.source}` +
    `, dist ${j.statics.viewportFit.dist}`);
  L.push(`- :hover reveals with no focus or touch fallback: ` +
    `${statics.hover.reveals.length}; mouse-only handlers: ` +
    `${statics.hover.handlers.length}`);
  L.push(`- :hover rules in the source CSS: ${statics.hover.stats.hoverRules}` +
    `, of them inside @media (hover: hover): ` +
    `${statics.hover.stats.guarded}`);
  L.push(`- command palette opened by: ${JSON.stringify(j.palette)}`);
  L.push(`- (hover: none) per device: ${j.hoverNone.join(", ")}`, "");
  L.push("## Failures per check per device", "");
  L.push(`| config | measured | n/a | ${head.join(" | ")} |`);
  L.push(`|---|---|---|${head.map(() => "---").join("|")}|`);
  for (const r of rows) {
    L.push(`| ${r.config} | ${r.measured} | ${r.na} | ` +
      `${head.map((c) => cell(r, c)).join(" | ")} |`);
  }
  L.push("", "## Devices covered by the same measurement", "");
  for (const [rep, list] of Object.entries(j.sameAs)) {
    L.push(`- ${rep}: also ${list.join(", ")}`);
  }
  L.push("", "## The 15 worst offenders", "");
  top.forEach((e, i) => L.push(`${i + 1}. [${e.check}] ${e.sel}: ` +
    `${e.hits} pages, ${e.devices} configs, ${e.routes.length} routes ` +
    `(${e.routes.slice(0, 4).join(", ")}), seats ${e.roles.join("/")}` +
    `${e.detail ? `, ${e.detail}` : ""}`));
  L.push("", "## Sideways scrollers that hide controls (review)", "");
  for (const s of j.scrollers.slice(0, 25)) {
    L.push(`- ${s.sel}: hides up to ${s.hidden} controls (first: ` +
      `${s.first}) on ${s.pages} pages, ${s.configs.length} configs: ` +
      `${s.configs.slice(0, 4).join(", ")}`);
  }
  L.push("", "## Taps that were blocked or fell back to the keyboard", "");
  for (const b of j.blocked) L.push(`- ${b}`);
  L.push("", "## Fixed bottom bars and the safe-area inset", "");
  for (const b of j.bars) {
    L.push(`- ${b.ok ? "PASS" : "FAIL"} ${b.sel} (seen ${b.seen}x)`);
  }
  L.push("", "## :hover reveals (static)", "");
  for (const h of statics.hover.reveals) {
    L.push(`- ${h.file}:${h.line} \`${h.selector}\` shows ${h.shows}`);
  }
  L.push("", "## Mouse-only handlers (static)", "");
  for (const h of statics.hover.handlers) {
    L.push(`- ${h.file}:${h.line} \`${h.text}\``);
  }
  L.push("", "## Routes not measured", "");
  for (const s of j.notMeasured) L.push(`- ${s}`);
  return L.join("\n") + "\n";
}
