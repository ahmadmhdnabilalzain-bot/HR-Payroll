import type { Fils } from "@payroll/engine";
import { count, money, text, type ExplainStep, type ExplainValue,
  type Explanation, type ExplainRule } from "../components/explain/types";
import { PRODUCT_NAME } from "../brand";
import { formatCount, formatNumber } from "../i18n/format";
import type { Lang } from "../i18n/types";
import { calcSocial, rate, weekStart } from "./calc";
import { acquisitionOf, campaignsOf, compareOf, contentOf, funnelOf,
  inRange, type Preset, type SortKey, CAREERS, JOB } from "./calc-deep";
import { pct, type Where } from "./explain";
import type { SocRow, WebRow } from "./model";
import { postNameIn } from "./seed-names";
import { say, type WordKey } from "./words";

/**
 * The explain drawers of the five analysis pages: what the figure is,
 * the rows it was added from, the rule, and what it leaves out. Built
 * from the same calc-deep functions as the screens. A figure that is not
 * computed still opens a drawer, which says why. Ids are `kind:key`.
 */
const num = (n: number, lang: Lang): string => formatCount(n, lang);
const cnt = (n: number, lang: Lang): ExplainValue =>
  count(n, signed(n, lang));

/** A change with a real minus sign (U+2212), as the website page. */
export function signed(n: number, lang: Lang, exact = false): string {
  const v = Math.abs(n);
  return `${n > 0 ? "+" : n < 0 ? "−" : ""}${exact ? formatNumber(v, lang)
    : num(v, lang)}`;
}

const rule = (lang: Lang, key: WordKey): ExplainRule => ({
  text: say(lang, key), status: "convention", statusLabel: null,
  citation: say(lang, "x.cite", { product: PRODUCT_NAME[lang] }) });

const split = (id: string): [string, string] => {
  const i = id.indexOf(":");
  return i < 0 ? [id, ""] : [id.slice(0, i), id.slice(i + 1)];
};

interface Base { id: string; title: string; subject: string;
  rules: WordKey[]; w: Where; summary?: WordKey }

const frame = (b: Base, result: ExplainValue,
  inputs: Explanation["inputs"], steps: ExplainStep[],
  notComputed: WordKey[] = ["x.not.people"]): Explanation => ({
  id: b.id, title: b.title, subject: b.subject,
  summary: say(b.w.lang, b.summary ?? b.rules[0] ?? "x.rule.sum"),
  result: { label: b.title, value: result },
  inputs, rules: b.rules.map((k) => rule(b.w.lang, k)), steps,
  notComputed: notComputed.map((k) => say(b.w.lang, k)),
  scope: say(b.w.lang, "x.scope") });

const from = (b: Base, n: number, what: string): string =>
  say(b.w.lang, "x.fromRowsOf", { n: num(n, b.w.lang),
    source: b.w.source, what });

/** A total: the parts added, then the total. */
function sumEx(b: Base, parts: { text: string; n: number }[], rows: number,
  asMoney = false): Explanation {
  const { lang } = b.w;
  const total = parts.reduce((n, p) => n + p.n, 0);
  const val = (n: number): ExplainValue => asMoney
    ? money(BigInt(n) as Fils) : cnt(n, lang);
  return frame(b, val(total),
    [{ label: b.title, value: cnt(rows, lang), from: from(b, rows,
      b.title) }],
    [...parts.map((p) => ({ text: p.text, value: val(p.n),
      op: "add" as const })),
    { text: say(lang, "x.step.total"), value: val(total),
      op: "total" as const }]);
}

/** A rate or share: a part over a whole, shown as a division. */
function ratioEx(b: Base, n: number, d: number, labels: [string, string],
  rows: number): Explanation {
  const { lang } = b.w;
  const r = rate(n, d);
  return frame(b, text(pct(r, lang)),
    [{ label: labels[0], value: cnt(n, lang), from: from(b, rows,
      labels[0]) },
    { label: labels[1], value: cnt(d, lang), from: from(b, rows,
      labels[1]) }],
    [{ text: say(lang, "x.step.divide", { a: num(n, lang),
      b: num(d, lang), r: pct(r, lang) }), value: text(pct(r, lang)) }]);
}

/** A change: this period, less the previous. */
function diffEx(b: Base, a: [string, number], p: [string, number],
  rows: number): Explanation {
  const { lang } = b.w;
  const d = a[1] - p[1];
  return frame(b, cnt(d, lang),
    [{ label: a[0], value: cnt(a[1], lang), from: from(b, rows, a[0]) },
      { label: p[0], value: cnt(p[1], lang), from: from(b, rows, p[0]) }],
    [{ text: a[0], value: cnt(a[1], lang), op: "add" },
      { text: say(lang, "a.x.minus", { what: p[0] }),
        value: cnt(p[1], lang), op: "less" },
      { text: say(lang, "x.step.total"), value: cnt(d, lang),
        op: "total" }]);
}

/** A percent change: the change over the previous figure. */
function pctEx(b: Base, a: number, p: number, rows: number)
  : Explanation {
  const { lang } = b.w;
  const r = p === 0 ? null : (a - p) / p;
  return frame(b, text(pct(r, lang)),
    [{ label: say(lang, "a.cmp.a"), value: cnt(a, lang),
      from: from(b, rows, b.title) },
    { label: say(lang, "a.cmp.b"), value: cnt(p, lang),
      from: from(b, rows, b.title) }],
    [{ text: r === null ? say(lang, "a.x.zeroBefore")
      : say(lang, "a.x.pctStep", { a: num(a, lang), b: num(p, lang),
        r: pct(r, lang) }), value: text(pct(r, lang)) }]);
}

/** A figure that is not computed, and the reason. */
function noteEx(b: Base, reason: WordKey): Explanation {
  const { lang } = b.w;
  return frame(b, text(say(lang, "a.notComputed")), [],
    [{ text: say(lang, reason) }]);
}

/** The parts of a total: one per week, from the rows' own days. */
function weekParts<R extends { date: string }>(rows: readonly R[],
  f: (r: R) => number, lang: Lang): { text: string; n: number }[] {
  const wk = new Map<string, number>();
  for (const r of rows) {
    const k = weekStart(r.date);
    wk.set(k, (wk.get(k) ?? 0) + f(r));
  }
  return [...wk.entries()].sort(([x], [y]) => x.localeCompare(y))
    .map(([k, n]) => ({ text: say(lang, "x.step.week", { date: k }), n }));
}

/** The id key of the totals line on the campaigns page. */
export const TOTAL_KEY = "\u0001";

const webSubject = (lang: Lang): string => say(lang, "t.website");
const conv = (r: WebRow): number => r.conversions ?? 0;
const hasConv = (rows: readonly WebRow[]): boolean =>
  rows.some((r) => r.conversions !== undefined);

/* ---------------------------------------------------------- 1 */

/** "total:visits|unique|apps|change|pct", and for a source key:
 * "visits|unique|share|apps|rate|change|pct:<key>". */
export function explainAcquisition(id: string, rows: readonly WebRow[],
  preset: Preset, w: Where): Explanation | undefined {
  const { lang } = w;
  const c = acquisitionOf(rows, preset);
  if (c.empty || c.a === null) return undefined;
  const [kind, key] = split(id);
  const total = kind === "total";
  const src = (r: WebRow): boolean => total || r.source === key;
  const cur = inRange(rows, c.a).filter(src);
  const prev = inRange(rows, c.enough ? c.b : null).filter(src);
  const what = total ? say(lang, "a.total") : say(lang,
    `s.${key}` as WordKey);
  const sub = total ? key : kind;
  const label = (k: WordKey): string => `${say(lang, k)}: ${what}`;
  const mk = (title: string, rules: WordKey[]): Base => ({
    id: `ins-acq-${id}`, title, subject: webSubject(lang), rules, w });
  const line = c.sources.find((x) => x.key === key);
  if (!total && line === undefined) return undefined;
  const pick = total ? c : line;
  if (pick === undefined) return undefined;
  const sumBy = (f: (r: WebRow) => number): number =>
    cur.reduce((n, r) => n + f(r), 0);
  switch (sub) {
    case "visits": return sumEx(mk(label("f.visits"), ["x.rule.sum"]),
      weekParts(cur, (r) => r.visits, lang), cur.length);
    case "unique": return sumEx(mk(label("f.unique"),
      ["x.rule.unique", "x.rule.sum"]),
    weekParts(cur, (r) => r.unique, lang), cur.length);
    case "share": return ratioEx(mk(label("f.share"), ["x.rule.share"]),
      pick.visits, c.visits, [say(lang, "f.visits"),
        say(lang, "x.sum.visits")], cur.length);
    case "apps": return !hasConv(cur)
      ? noteEx(mk(label("a.apps"), ["a.x.apps"]), "a.x.noApps")
      : sumEx(mk(label("a.apps"), ["a.x.apps", "x.rule.sum"]),
        weekParts(cur, conv, lang), cur.length);
    case "rate": return !hasConv(cur)
      ? noteEx(mk(label("a.convRate"), ["a.x.conv"]), "a.x.noApps")
      : ratioEx(mk(label("a.convRate"), ["a.x.conv"]),
        sumBy(conv), pick.visits, [say(lang, "a.apps"),
          say(lang, "f.visits")], cur.length);
    case "change": case "pct": {
      const b = mk(label(sub === "pct" ? "a.changePct" : "a.change"),
        sub === "pct" ? ["a.x.pct", "a.x.window"]
          : ["a.x.change", "a.x.window"]);
      if (!c.enough || pick.prevVisits === null) {
        return noteEx(b, "a.x.noEarlier");
      }
      const parts: [[string, number], [string, number]] =
        [[say(lang, "a.pd"), pick.visits],
          [say(lang, "a.prev"), pick.prevVisits]];
      return sub === "pct"
        ? pctEx(b, parts[0][1], parts[1][1], cur.length + prev.length)
        : diffEx(b, parts[0], parts[1], cur.length + prev.length);
    }
    default: return undefined;
  }
}

/* ---------------------------------------------------------- 2 */

/** "visits|unique|apps|rate|posts|reach|eng|srate|spend:<campaign>";
 * the empty key is the "No campaign" group, TOTAL_KEY the totals. */
export function explainCampaigns(id: string, web: readonly WebRow[],
  soc: readonly SocRow[], w: Where): Explanation | undefined {
  const { lang } = w;
  const c = campaignsOf(web, soc);
  if (c.empty) return undefined;
  const [kind, key] = split(id);
  const all = key === TOTAL_KEY;
  const line = all ? c.total : c.lines.find((x) => x.key === key);
  if (line === undefined) return undefined;
  const nm = (r: { campaign?: string | undefined }): boolean =>
    all || (r.campaign ?? "").trim() === key;
  const ws = web.filter(nm);
  const ss = soc.filter(nm);
  const what = all ? say(lang, "a.total") : key === ""
    ? say(lang, "a.noCampaign") : key;
  const mk = (k: WordKey, rules: WordKey[], soc2 = false): Base => ({
    id: `ins-cam-${id}`, title: `${say(lang, k)}: ${what}`,
    subject: say(lang, soc2 ? "t.social" : "t.website"),
    rules: [...rules, "a.x.campaign"], w });
  const plat = (r: SocRow): string => say(lang, `p.${r.platform}` as
    WordKey);
  const byPlat = (f: (r: SocRow) => number): { text: string; n: number }[] =>
    [...new Set(ss.map(plat))].map((p) => ({ text: p,
      n: ss.filter((r) => plat(r) === p).reduce((n, r) => n + f(r), 0) }));
  switch (kind) {
    case "visits": return sumEx(mk("f.visits", ["x.rule.sum"]),
      weekParts(ws, (r) => r.visits, lang), ws.length);
    case "unique": return sumEx(mk("f.unique", ["x.rule.unique"]),
      weekParts(ws, (r) => r.unique, lang), ws.length);
    case "apps": return line.applications === null
      ? noteEx(mk("a.apps", ["a.x.apps"]), "a.x.noApps")
      : sumEx(mk("a.apps", ["a.x.apps"]), weekParts(ws, conv, lang),
        ws.length);
    case "rate": return line.applications === null
      ? noteEx(mk("a.convRate", ["a.x.conv"]), "a.x.noApps")
      : ratioEx(mk("a.convRate", ["a.x.conv"]), line.applications,
        line.visits, [say(lang, "a.apps"), say(lang, "f.visits")],
        ws.length);
    case "posts": return sumEx(mk("f.posts", ["x.rule.sum"], true),
      byPlat((r) => r.posts), ss.length);
    case "reach": return sumEx(mk("f.reach", ["x.rule.sum"], true),
      byPlat((r) => r.reach), ss.length);
    case "eng": return sumEx(mk("f.engagements", ["x.rule.sum"], true),
      byPlat((r) => r.engagements), ss.length);
    case "srate": return ratioEx(mk("f.rate", ["x.rule.rate"], true),
      line.engagements, line.reach, [say(lang, "f.engagements"),
        say(lang, "f.reach")], ss.length);
    case "spend": return sumEx(mk("f.spend", ["a.x.spend"], true),
      byPlat((r) => r.spendFils ?? 0), ss.length, true);
    default: return undefined;
  }
}

/* ---------------------------------------------------------- 3 */

/** "step|rate|drop:<visits|careers|job|apps>" for the website and
 * "ss|sr:<reach|eng|gain>" for social. */
export function explainFunnel(id: string, web: readonly WebRow[],
  soc: readonly SocRow[], w: Where): Explanation | undefined {
  const { lang } = w;
  const f = funnelOf(web, soc);
  const [kind, key] = split(id);
  const fw = (k: string): WordKey => `a.f.${k}` as WordKey;
  if (kind === "ss" || kind === "sr") {
    const i = f.social.findIndex((x) => x.id === key);
    const st = f.social[i];
    if (st === undefined) return undefined;
    const b: Base = { id: `ins-fun-${id}`, title: say(lang, fw(key)),
      subject: say(lang, "t.social"),
      rules: key === "gain" ? ["a.x.gain", "a.x.step"] : ["a.x.step"],
      w };
    const c = calcSocial(soc);
    if (kind === "ss") {
      if (st.count === null) return noteEx(b, "a.x.noGain");
      const parts = c.platforms.flatMap((p) => {
        const n = key === "reach" ? p.reach : key === "eng"
          ? p.engagements : p.followerChange;
        return n === null ? [] : [{ text: say(lang,
          `p.${p.platform}` as WordKey), n }];
      });
      return sumEx(b, parts, c.rows);
    }
    const before = f.social[i - 1]?.count ?? null;
    if (st.stepRate === null || before === null || st.count === null) {
      return noteEx(b, key === "gain" ? "a.x.noGain" : "a.x.dropNeg");
    }
    return ratioEx(b, st.count, before, [say(lang, fw(key)),
      say(lang, fw(f.social[i - 1]?.id ?? key))], c.rows);
  }
  const i = f.web.findIndex((x) => x.id === key);
  const st = f.web[i];
  if (st === undefined || (kind !== "step" && kind !== "rate" &&
    kind !== "drop")) return undefined;
  const sub: WordKey[] = key === "careers" ? ["a.x.careers"]
    : key === "job" ? ["a.x.job"] : key === "apps" ? ["a.x.apps"] : [];
  const b: Base = { id: `ins-fun-${id}`, title: say(lang, fw(key)),
    subject: webSubject(lang), rules: [...sub, "a.x.step"], w };
  const pageOf = (r: WebRow): boolean => key === "visits" ||
    (key === "careers" ? r.page.startsWith(CAREERS)
      : r.page.startsWith(JOB));
  const rowsOf = web.filter(pageOf);
  const prevId = f.web[i - 1]?.id;
  if (st.count === null) return noteEx(b, "a.x.noApps");
  if (kind === "step") {
    return sumEx(b, weekParts(rowsOf, key === "apps" ? conv
      : (r) => r.visits, lang), rowsOf.length);
  }
  const before = f.web[i - 1]?.count;
  if (prevId === undefined || before === null || before === undefined) {
    return noteEx(b, "a.x.noApps");
  }
  const labels: [string, string] = [say(lang, fw(key)),
    say(lang, fw(prevId))];
  return kind === "rate"
    ? ratioEx(b, st.count, before, labels, web.length)
    : diffEx(b, [labels[1], before], [labels[0], st.count], web.length);
}

/* ---------------------------------------------------------- 4 */

/** "visits|share|apps|rate:<page>" and "preach|peng|prate:<n>" where
 * n is the post's place in the list for these settings. */
export function explainContent(id: string, web: readonly WebRow[],
  soc: readonly SocRow[], pf: string, sort: SortKey, w: Where)
  : Explanation | undefined {
  const { lang } = w;
  const c = contentOf(web, soc, pf, sort);
  const [kind, key] = split(id);
  if (kind.startsWith("p") && kind !== "page") {
    const p = c.posts[Number(key)];
    if (p === undefined) return undefined;
    const b: Base = { id: `ins-con-${id}`, title: postNameIn(p.post, lang),
      subject: say(lang, "t.social"), rules: ["a.x.post"], w };
    const one = say(lang, "a.x.onePost", { source: w.source });
    if (kind === "preach" || kind === "peng") {
      return sumEx({ ...b, rules: ["x.rule.sum"] }, [{ text: one,
        n: kind === "preach" ? p.reach : p.engagements }], 1);
    }
    if (kind !== "prate") return undefined;
    return ratioEx({ ...b, rules: ["x.rule.rate"] }, p.engagements,
      p.reach, [say(lang, "f.engagements"), say(lang, "f.reach")], 1);
  }
  const line = c.pages.find((x) => x.page === key);
  if (line === undefined) return undefined;
  const mine = web.filter((r) => r.page === key);
  const b = (k: WordKey, rules: WordKey[]): Base => ({
    id: `ins-con-${id}`, title: `${say(lang, k)}: ${key}`,
    subject: webSubject(lang), rules, w });
  switch (kind) {
    case "visits": return sumEx(b("f.visits", ["x.rule.sum"]),
      weekParts(mine, (r) => r.visits, lang), mine.length);
    case "share": return ratioEx(b("f.share", ["x.rule.share"]),
      line.visits, c.visits, [say(lang, "f.visits"),
        say(lang, "x.sum.visits")], mine.length);
    case "apps": return line.applications === null
      ? noteEx(b("a.apps", ["a.x.apps"]), "a.x.noApps")
      : sumEx(b("a.apps", ["a.x.apps"]), weekParts(mine, conv, lang),
        mine.length);
    case "rate": return line.applications === null
      ? noteEx(b("a.convRate", ["a.x.conv"]), "a.x.noApps")
      : ratioEx(b("a.convRate", ["a.x.conv"]), line.applications,
        line.visits, [say(lang, "a.apps"), say(lang, "f.visits")],
        mine.length);
    default: return undefined;
  }
}

/* ---------------------------------------------------------- 5 */

/** "<metric>:<a|b|change|pct>" where the metric is visits, unique,
 * apps (website) or reach, eng, rate, posts, gain (social). */
export function explainCompare(id: string, web: readonly WebRow[],
  soc: readonly SocRow[], preset: Preset, w: Where)
  : Explanation | undefined {
  const { lang } = w;
  const c = compareOf(web, soc, preset);
  const [key, which] = split(id);
  const isWeb = ["visits", "unique", "apps"].includes(key);
  const side = isWeb ? c.web : c.soc;
  const m = side.metrics.find((x) => x.key === key);
  if (m === undefined || side.a === null) return undefined;
  const title = say(lang, `a.m.${key}` as WordKey);
  const subject = say(lang, isWeb ? "t.website" : "t.social");
  const b: Base = { id: `ins-cmp-${id}`, title, subject, w,
    rules: which === "pct" ? ["a.x.pct", "a.x.window"]
      : which === "change" ? ["a.x.change", "a.x.window"]
        : [key === "rate" ? "x.rule.rate" : "x.rule.sum", "a.x.window"] };
  const win = which === "b" ? side.b : side.a;
  const wrows = isWeb ? inRange(web, win) : inRange(soc, win);
  if (which === "a" || which === "b") {
    const v = which === "a" ? m.a : m.b;
    if (v === null || win === null) {
      return noteEx(b, !side.enough && which === "b" ? "a.x.noEarlier"
        : key === "apps" ? "a.x.noApps" : "a.x.noGain");
    }
    return partsOf(b, key, wrows as never, lang);
  }
  if (m.a === null || m.b === null) {
    return noteEx(b, !side.enough ? "a.x.noEarlier"
      : key === "apps" ? "a.x.noApps" : "a.x.noGain");
  }
  const rows = isWeb ? inRange(web, side.a).length +
    inRange(web, side.b).length : inRange(soc, side.a).length +
    inRange(soc, side.b).length;
  if (m.kind === "rate") return rateDelta(b, m.a, m.b, which, rows, lang);
  return which === "pct" ? pctEx(b, m.a, m.b, rows)
    : diffEx(b, [say(lang, "a.cmp.a"), m.a], [say(lang, "a.cmp.b"), m.b],
      rows);
}

type Rows = (WebRow | SocRow)[];

function partsOf(b: Base, key: string, rows: Rows, lang: Lang)
  : Explanation {
  const wr = rows as WebRow[];
  const sr = rows as SocRow[];
  switch (key) {
    case "visits": return sumEx(b, weekParts(wr, (r) => r.visits, lang),
      rows.length);
    case "unique": return sumEx(b, weekParts(wr, (r) => r.unique, lang),
      rows.length);
    case "apps": return sumEx(b, weekParts(wr, conv, lang), rows.length);
    case "reach": return sumEx(b, weekParts(sr, (r) => r.reach, lang),
      rows.length);
    case "eng": return sumEx(b, weekParts(sr,
      (r) => r.engagements, lang), rows.length);
    case "posts": return sumEx(b, weekParts(sr, (r) => r.posts, lang),
      rows.length);
    case "rate": {
      const eng = sr.reduce((n, r) => n + r.engagements, 0);
      return ratioEx(b, eng, sr.reduce((n, r) => n + r.reach, 0),
        [say(lang, "f.engagements"), say(lang, "f.reach")], rows.length);
    }
    default: {
      const c = calcSocial(sr);
      return sumEx(b, c.platforms.flatMap((p) => p.followerChange === null
        ? [] : [{ text: say(lang, `p.${p.platform}` as WordKey),
          n: p.followerChange }]), rows.length);
    }
  }
}

/** A change in a rate is in points, never a count. */
function rateDelta(b: Base, a: number, p: number, which: string,
  rows: number, lang: Lang): Explanation {
  const d = Math.round((a - p) * 1000) / 10;
  const rel = p === 0 ? null : (a - p) / p;
  const out = which === "pct" ? pct(rel, lang)
    : say(lang, "a.pts", { n: signed(d, lang) });
  return frame(b, text(out),
    [{ label: say(lang, "a.cmp.a"), value: text(pct(a, lang)),
      from: from(b, rows, b.title) },
    { label: say(lang, "a.cmp.b"), value: text(pct(p, lang)),
      from: from(b, rows, b.title) }],
    [{ text: which === "pct" ? rel === null
      ? say(lang, "a.x.zeroBefore")
      : say(lang, "a.x.pctStep", { a: pct(a, lang), b: pct(p, lang),
        r: out })
      : `${pct(a, lang)} \u2212 ${pct(p, lang)} = ${out}`,
    value: text(out) }]);
}
