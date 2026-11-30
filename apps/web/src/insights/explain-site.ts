import { count, text, type ExplainRule, type ExplainValue,
  type Explanation } from "../components/explain/types";
import { PRODUCT_NAME } from "../brand";
import { formatNumber } from "../i18n/format";
import type { Lang } from "../i18n/types";
import { rate, weekStart } from "./calc";
import { applicationsOf, changeOf, inWindow, siteOf, windowsOf }
  from "./calc-site";
import { explainWebsite, pct, type Where } from "./explain";
import type { WebRow } from "./model";
import { say, type WordKey } from "./words";

/**
 * The explain drawers of the website module's own figures: applications,
 * applications per visit, the change on the previous 28 days, the
 * applications of a source or a page, and the plain sentences (which open
 * the working of the figure they state). Ids: "apps", "apps:rate",
 * "visits:trend", "apps:trend", "source-apps:<k>", "page-apps:<k>",
 * "read:source|page|trend|device". Anything else is explainWebsite's.
 * A figure that is not computed still opens a drawer that says why.
 */
const num = (n: number, lang: Lang): string => formatNumber(n, lang);
const cnt = (n: number, lang: Lang): ExplainValue => count(n, num(n, lang));

const rule = (lang: Lang, key: WordKey): ExplainRule => ({
  text: say(lang, key), status: "convention", statusLabel: null,
  citation: say(lang, "x.cite", { product: PRODUCT_NAME[lang] }) });

interface Base { id: string; title: string; w: Where; rules: WordKey[] }

const frame = (b: Base, result: ExplainValue,
  inputs: Explanation["inputs"], steps: Explanation["steps"])
  : Explanation => ({ id: b.id, title: b.title,
  subject: say(b.w.lang, "t.website"), summary: say(b.w.lang, b.rules[0] ??
    "ws.x.apps"), result: { label: b.title, value: result }, inputs,
  rules: b.rules.map((k) => rule(b.w.lang, k)), steps,
  notComputed: [say(b.w.lang, "x.not.people")],
  scope: say(b.w.lang, "x.scope") });

const fromRows = (b: Base, n: number): string => say(b.w.lang,
  "x.fromRowsOf", { n: num(n, b.w.lang), source: b.w.source,
    what: b.title });

function note(b: Base, reason: WordKey): Explanation {
  return frame({ ...b, rules: [reason] },
    text(say(b.w.lang, "ws.x.notComputed")), [],
    [{ text: say(b.w.lang, reason) }]);
}

/** Applications of some rows, added week by week. */
function appsSum(b: Base, rows: readonly WebRow[]): Explanation {
  const { lang } = b.w;
  const wk = new Map<string, number>();
  for (const r of rows) {
    wk.set(weekStart(r.date), (wk.get(weekStart(r.date)) ?? 0) +
      (r.conversions ?? 0));
  }
  const parts = [...wk.entries()].sort(([x], [y]) => x.localeCompare(y));
  const total = parts.reduce((n, [, v]) => n + v, 0);
  return frame(b, cnt(total, lang),
    [{ label: b.title, value: cnt(total, lang),
      from: fromRows(b, rows.length) }],
    [...parts.map(([k, v]) => ({ text: say(lang, "x.step.week",
      { date: k }), value: cnt(v, lang), op: "add" as const })),
    { text: say(lang, "x.step.total"), value: cnt(total, lang),
      op: "total" as const }]);
}

function change(b: Base, cur: number | null, prev: number | null,
  n: [number, number], enough: boolean, none: WordKey): Explanation {
  const { lang } = b.w;
  if (!enough) return note(b, "ws.x.noEarlier");
  if (cur === null || prev === null) return note(b, none);
  const r = changeOf(cur, prev);
  if (r === null) return note(b, "ws.x.zeroBefore");
  const shown = `${r > 0 ? "+" : r < 0 ? "−" : ""}${pct(Math.abs(r), lang)}`;
  return frame({ ...b, rules: ["ws.x.pct", "ws.x.window"] }, text(shown),
    [{ label: say(lang, "ws.x.last"), value: cnt(cur, lang),
      from: fromRows(b, n[0]) },
    { label: say(lang, "ws.x.prev"), value: cnt(prev, lang),
      from: fromRows(b, n[1]) }],
    [{ text: say(lang, "ws.x.pctStep", { a: num(cur, lang),
      b: num(prev, lang), r: shown }), value: text(shown) }]);
}

export function explainSite(id: string, rows: readonly WebRow[], w: Where)
  : Explanation | undefined {
  const { lang } = w;
  const site = siteOf(rows);
  if (site.empty) return undefined;
  const i = id.indexOf(":");
  const kind = i < 0 ? id : id.slice(0, i);
  const key = i < 0 ? "" : id.slice(i + 1);
  const b = (idx: string, title: string, rules: WordKey[]): Base =>
    ({ id: `ins-site-${idx}`, title, w, rules });
  if (kind === "read") {
    if (key === "source" && site.sources[0] !== undefined) {
      return explainWebsite(`source:${site.sources[0].key}`, rows, w);
    }
    if (key === "page" && site.pages[0] !== undefined) {
      return explainWebsite(`page:${site.pages[0].key}`, rows, w);
    }
    if (key === "device" && site.devices[0] !== undefined) {
      return explainWebsite(`device:${site.devices[0].key}`, rows, w);
    }
    if (key === "trend") {
      return explainSite(site.trend.applications !== null ? "apps:trend"
        : "visits:trend", rows, w);
    }
    return undefined;
  }
  const win = windowsOf(rows);
  const split = (f: (x: WebRow[]) => number | null) => {
    if (win === null) return [null, null, [0, 0]] as const;
    const cur = inWindow(rows, win.cur);
    const prev = inWindow(rows, win.prev);
    return [f(cur), f(prev), [cur.length, prev.length]] as const;
  };
  const visitsOf = (x: WebRow[]): number =>
    x.reduce((n, r) => n + r.visits, 0);
  if (id === "apps") {
    const base = b("apps", say(lang, "ws.apps"), ["ws.x.apps"]);
    return site.applications === null ? note(base, "ws.x.noApps")
      : appsSum(base, rows);
  }
  if (id === "apps:rate") {
    const base = b("rate", say(lang, "ws.rate"), ["ws.x.rate"]);
    if (site.applications === null) return note(base, "ws.x.noApps");
    const r = rate(site.applications, site.visits);
    const shown = pct(r, lang);
    return frame(base, text(shown),
      [{ label: say(lang, "ws.apps"), value: cnt(site.applications, lang),
        from: fromRows(base, rows.length) },
      { label: say(lang, "f.visits"), value: cnt(site.visits, lang),
        from: fromRows(base, rows.length) }],
      [{ text: say(lang, "x.step.divide", { a: num(site.applications, lang),
        b: num(site.visits, lang), r: shown }), value: text(shown) }]);
  }
  if (id === "visits:trend") {
    const [cur, prev, n] = split(visitsOf);
    return change(b("visits-trend", say(lang, "ws.change.visits"), []),
      cur, prev, [n[0], n[1]], win?.enough ?? false, "ws.x.noEarlier");
  }
  if (id === "apps:trend") {
    const [cur, prev, n] = split(applicationsOf);
    return change(b("apps-trend", say(lang, "ws.change"), []), cur, prev,
      [n[0], n[1]], win?.enough ?? false, "ws.x.noApps");
  }
  if (kind === "source-apps" || kind === "page-apps") {
    const part = rows.filter((r) =>
      (kind === "source-apps" ? r.source : r.page) === key);
    if (part.length === 0) return undefined;
    const base = b(`${kind}-${key}`, kind === "source-apps"
      ? say(lang, `s.${key}` as WordKey) : key, ["ws.x.apps"]);
    return applicationsOf(part) === null ? note(base, "ws.x.noApps")
      : appsSum(base, part);
  }
  return explainWebsite(id, rows, w);
}
