import type { Fils } from "@payroll/engine";
import { count, money, text, type ExplainValue, type Explanation,
  type ExplainRule, type ExplainStep } from "../components/explain/types";
import { PRODUCT_NAME } from "../brand";
import { formatNumber } from "../i18n/format";
import type { Lang } from "../i18n/types";
import { rate, weekStart } from "./calc";
import { BREAKDOWN_KINDS, bestPostOf, followerSpan, hourStats, hubOf,
  trendParts, type BreakdownKind, type Hub } from "./calc-hub";
import { signed } from "./explain-deep";
import type { Where } from "./explain";
import { PLATFORMS, type Platform, type SocRow } from "./model";
import { platformReading, readingEntries, topKind } from "./readings";
import { postNameIn } from "./seed-names";
import { say, type WordKey } from "./words";

/**
 * The explain drawers of the main dashboard and the platform pages:
 * every hub figure and every sentence. Ids: "followers", "growth",
 * "posts", "reach", "engagements", "spend", "likes", "comments",
 * "shares", "saves", "clicks", "rate", "best-post", "best-hour",
 * "most-active", "most-engaged", "trend", each with a ":<platform>"
 * suffix for one platform, and "reading:<figure id>" (or
 * "reading:platform:<platform>") for a sentence. Built from the same
 * rows and calc as the screen, so the two agree; counts add up in
 * steps. A figure that is not computed still opens a drawer that says
 * why; a figure with no rows at all gives undefined.
 */
const num = (n: number, lang: Lang): string => formatNumber(n, lang);
const cnt = (n: number, lang: Lang): ExplainValue =>
  count(n, signed(n, lang));
const pct = (r: number | null, lang: Lang): string => r === null
  ? say(lang, "f.noRate") : `${signed(Math.round(r * 1000) / 10, lang)}%`;
const share = (r: number | null, lang: Lang): string => r === null
  ? say(lang, "f.noRate") : `${num(Math.round(r * 1000) / 10, lang)}%`;
const hourText = (h: number): string => `${String(h).padStart(2, "0")}:00`;

const rule = (lang: Lang, key: WordKey): ExplainRule => ({
  text: say(lang, key), status: "convention", statusLabel: null,
  citation: say(lang, "x.cite", { product: PRODUCT_NAME[lang] }) });

const name = (p: string, lang: Lang): string => say(lang,
  `p.${p}` as WordKey);

interface Ctx { rows: readonly SocRow[]; key: string; w: Where;
  subject: string; id: string }

interface Frame { title: string; summary: WordKey; rules: WordKey[];
  result: ExplainValue; inputs: Explanation["inputs"];
  steps: ExplainStep[]; notComputed?: WordKey[] }

function frame(c: Ctx, f: Frame): Explanation {
  const { lang } = c.w;
  return { id: c.id, title: f.title, subject: c.subject,
    summary: say(lang, f.summary), result: { label: f.title,
      value: f.result }, inputs: f.inputs,
    rules: f.rules.map((k) => rule(lang, k)), steps: f.steps,
    notComputed: (f.notComputed ?? ["x.not.people", "h.x.not.private"])
      .map((k) => say(lang, k)), scope: say(lang, "x.scope") };
}

const fromRows = (c: Ctx, what: string): string => say(c.w.lang,
  "x.fromRowsOf", { n: num(c.rows.length, c.w.lang), source: c.w.source,
    what });

/** The parts of a total: one per platform, or one per week on a
 * platform's own page. */
function partsOf(c: Ctx, f: (rs: readonly SocRow[]) => number,
  keep: (rs: readonly SocRow[]) => boolean = () => true)
  : { text: string; n: number }[] {
  const { lang } = c.w;
  if (c.key === "") {
    return PLATFORMS.map((p) => ({ p, rs: c.rows.filter((r) =>
      r.platform === p) })).filter((x) => x.rs.length > 0 && keep(x.rs))
      .map((x) => ({ text: name(x.p, lang), n: f(x.rs) }));
  }
  const weeks = [...new Set(c.rows.map((r) => weekStart(r.date)))].sort();
  return weeks.map((wk) => ({ text: say(lang, "x.step.week",
    { date: wk }), n: f(c.rows.filter((r) => weekStart(r.date) === wk)) }));
}

function sumOf(c: Ctx, title: WordKey, summary: WordKey,
  f: (rs: readonly SocRow[]) => number, asMoney = false,
  keep?: (rs: readonly SocRow[]) => boolean, extra: WordKey[] = [])
  : Explanation {
  const { lang } = c.w;
  const parts = partsOf(c, f, keep);
  const total = parts.reduce((n, p) => n + p.n, 0);
  const val = (n: number): ExplainValue => asMoney
    ? money(BigInt(n) as Fils) : cnt(n, lang);
  const t = say(lang, title);
  return frame(c, { title: t, summary, rules: [summary, ...extra],
    result: val(total),
    inputs: [{ label: t, value: count(c.rows.length,
      num(c.rows.length, lang)), from: fromRows(c, t) }],
    steps: [...parts.map((p) => ({ text: p.text, value: val(p.n),
      op: "add" as const })), { text: say(lang, "x.step.total"),
      value: val(total), op: "total" as const }],
    notComputed: ["x.not.people", "h.x.not.private", ...extra] });
}

function followers(c: Ctx): Explanation | undefined {
  const { lang } = c.w;
  const latest = (rs: readonly SocRow[]): number | null =>
    followerSpan(rs)?.last ?? null;
  const parts = (c.key === "" ? PLATFORMS.map((p) => ({ p,
    n: latest(c.rows.filter((r) => r.platform === p)) })) : [{ p: c.key,
    n: latest(c.rows) }]).flatMap((x) => x.n === null ? []
    : [{ text: say(lang, "x.step.latest", { platform: name(x.p, lang) }),
      n: x.n }]);
  if (parts.length === 0) return undefined;
  const total = parts.reduce((n, p) => n + p.n, 0);
  const t = say(lang, "f.followers");
  return frame(c, { title: t, summary: "x.rule.followers",
    rules: ["x.rule.followers"], result: cnt(total, lang),
    inputs: [{ label: t, value: count(c.rows.length,
      num(c.rows.length, lang)), from: fromRows(c, t) }],
    steps: [...parts.map((p) => ({ text: p.text, value: cnt(p.n, lang),
      op: "add" as const })), { text: say(lang, "x.step.total"),
      value: cnt(total, lang), op: "total" as const }] });
}

function growth(c: Ctx): Explanation {
  const { lang } = c.w;
  const t = say(lang, "h.f.growth");
  const spans = (c.key === "" ? PLATFORMS : [c.key as Platform])
    .flatMap((p) => {
      const s = followerSpan(c.rows.filter((r) => r.platform === p));
      return s === null || s.count < 2 ? [] : [{ p, s }];
    });
  const inputs = [{ label: say(lang, "f.followers"),
    value: count(c.rows.length, num(c.rows.length, lang)),
    from: fromRows(c, say(lang, "f.followers")) }];
  if (spans.length === 0) {
    return frame(c, { title: t, summary: "h.x.rule.growth",
      rules: ["h.x.rule.growth"], result: text(say(lang, "f.noRate")),
      inputs, steps: [{ text: say(lang, "h.x.step.needTwo") }] });
  }
  const change = spans.reduce((n, x) => n + x.s.last - x.s.first, 0);
  const first = spans.reduce((n, x) => n + x.s.first, 0);
  const r = first > 0 ? change / first : null;
  const steps: ExplainStep[] = c.key === ""
    ? spans.map((x) => ({ text: name(x.p, lang),
      value: cnt(x.s.last - x.s.first, lang), op: "add" as const }))
    : [{ text: say(lang, "x.step.latest", { platform: c.subject }),
      value: cnt(spans[0]?.s.last ?? 0, lang), op: "add" as const },
    { text: say(lang, "h.x.step.first", { platform: c.subject }),
      value: cnt(spans[0]?.s.first ?? 0, lang), op: "less" as const }];
  steps.push({ text: say(lang, "h.x.step.change"),
    value: cnt(change, lang), op: "total" });
  steps.push({ text: say(lang, "x.step.divide", { a: signed(change, lang),
    b: num(first, lang), r: pct(r, lang) }),
    value: text(pct(r, lang)) });
  return frame(c, { title: t, summary: "h.x.rule.growth",
    rules: ["h.x.rule.growth"], result: text(pct(r, lang)), inputs,
    steps });
}

function rateOf(c: Ctx): Explanation {
  const { lang } = c.w;
  const reach = c.rows.reduce((n, r) => n + r.reach, 0);
  const eng = c.rows.reduce((n, r) => n + r.engagements, 0);
  const r = rate(eng, reach);
  const t = say(lang, "f.rate");
  const line = say(lang, "x.step.divide", { a: num(eng, lang),
    b: num(reach, lang), r: share(r, lang) });
  return frame(c, { title: t, summary: "x.rule.rate",
    rules: ["x.rule.rate"], result: text(share(r, lang)),
    inputs: [{ label: say(lang, "f.engagements"),
      value: count(eng, num(eng, lang)), from: fromRows(c,
        say(lang, "f.engagements")) },
    { label: say(lang, "f.reach"), value: count(reach, num(reach, lang)),
      from: fromRows(c, say(lang, "f.reach")) }],
    steps: [{ text: line, value: text(share(r, lang)) }] });
}

function bestPost(c: Ctx): Explanation {
  const { lang } = c.w;
  const t = say(lang, "h.f.bestPost");
  const titled = c.rows.filter((r) => r.post.trim() !== "");
  const b = bestPostOf(c.rows);
  const inputs = [{ label: say(lang, "f.posts"), value: count(
    titled.length, num(titled.length, lang)), from: fromRows(c, t) }];
  if (b === null) {
    return frame(c, { title: t, summary: "h.x.rule.bestPost",
      rules: ["h.x.rule.bestPost"], result: text(say(lang, "f.noRate")),
      inputs, steps: [{ text: say(lang, "f.noPosts") }] });
  }
  return frame(c, { title: t, summary: "h.x.rule.bestPost",
    rules: ["h.x.rule.bestPost"], result: cnt(b.engagements, lang),
    inputs, steps: [{ text: say(lang, "h.x.step.post", {
      post: postNameIn(b.post, lang),
      platform: name(b.platform, lang), date: b.date, n: num(
        titled.length, lang) }), value: cnt(b.engagements, lang) }] });
}

function bestHour(c: Ctx): Explanation {
  const { lang } = c.w;
  const t = say(lang, "h.f.bestHour");
  const stats = hourStats(c.rows);
  const inputs = [{ label: say(lang, "f.posts"), value: count(
    stats.reduce((n, s) => n + s.posts, 0), num(stats.reduce((n, s) =>
      n + s.posts, 0), lang)), from: fromRows(c, t) }];
  let best: (typeof stats)[number] | null = null;
  for (const s of stats) {
    if (best === null || s.engagements * best.posts >
      best.engagements * s.posts) best = s;
  }
  if (best === null) {
    return frame(c, { title: t, summary: "h.x.rule.bestHour",
      rules: ["h.x.rule.bestHour"], result: text(say(lang, "f.noRate")),
      inputs, steps: [{ text: say(lang, "h.x.step.noHour") }] });
  }
  return frame(c, { title: t, summary: "h.x.rule.bestHour",
    rules: ["h.x.rule.bestHour"], result: text(hourText(best.hour)),
    inputs, steps: stats.map((s) => ({ text: say(lang, "h.x.step.hour",
      { hour: hourText(s.hour), n: num(s.posts, lang),
        avg: num(Math.round(s.engagements / s.posts), lang) }),
    value: count(Math.round(s.engagements / s.posts), num(Math.round(
      s.engagements / s.posts), lang)) })) });
}

function trend(c: Ctx): Explanation {
  const { lang } = c.w;
  const t = say(lang, "h.f.trend");
  const p = trendParts(c.rows);
  const inputs = [{ label: say(lang, "f.engagements"), value: count(
    c.rows.length, num(c.rows.length, lang)), from: fromRows(c, t) }];
  if (p === null) {
    return frame(c, { title: t, summary: "h.x.rule.trend",
      rules: ["h.x.rule.trend"], result: text(say(lang, "f.noRate")),
      inputs, steps: [{ text: say(lang, "f.noRate") }] });
  }
  const r = p.covered && p.before > 0 ? (p.last - p.before) / p.before
    : null;
  const steps: ExplainStep[] = [{ text: say(lang, "h.x.step.last",
    { from: p.lastFrom, to: p.to }), value: cnt(p.last, lang) },
  { text: say(lang, "h.x.step.before", { from: p.beforeFrom,
    to: p.beforeTo }), value: cnt(p.before, lang) }];
  steps.push(r === null ? { text: say(lang, "h.x.step.noTrend") }
    : { text: say(lang, "x.step.divide", { a: signed(p.last - p.before,
      lang), b: num(p.before, lang), r: pct(r, lang) }),
    value: text(pct(r, lang)) });
  return frame(c, { title: t, summary: "h.x.rule.trend",
    rules: ["h.x.rule.trend"], result: text(pct(r, lang)), inputs,
    steps });
}

function leaders(c: Ctx, hub: Hub, by: "active" | "engaged")
  : Explanation {
  const { lang } = c.w;
  const t = say(lang, by === "active" ? "h.f.mostActive"
    : "h.f.mostEngaged");
  const key: WordKey = by === "active" ? "h.x.rule.mostActive"
    : "h.x.rule.mostEngaged";
  const lead = by === "active" ? hub.mostActive : hub.mostEngaged;
  const steps = hub.platforms.map((p) => ({ text: by === "active"
    ? name(p.platform, lang) : say(lang, "h.x.step.rateOf",
      { platform: name(p.platform, lang), a: num(p.engagements, lang),
        b: num(p.reach, lang), r: share(p.rate, lang) }),
  value: by === "active" ? cnt(p.posts, lang)
    : text(share(p.rate, lang)) }));
  const own = c.key === "" ? null : hub.platforms.find((p) =>
    p.platform === c.key) ?? null;
  const result: ExplainValue = own !== null
    ? (by === "active" ? cnt(own.posts, lang)
      : text(share(own.rate, lang)))
    : text(lead === null ? say(lang, "f.noRate") : name(lead, lang));
  return frame(c, { title: t, summary: key, rules: [key], result,
    inputs: [{ label: say(lang, by === "active" ? "f.posts" : "f.rate"),
      value: count(hub.platforms.length, num(hub.platforms.length, lang)),
      from: fromRows(c, t) }],
    steps: steps.length > 0 ? steps : [{ text: say(lang, "f.noRate") }] });
}

const FIGURES = ["followers", "growth", "posts", "reach", "engagements",
  "spend", "rate", "best-post", "best-hour", "most-active",
  "most-engaged", "trend", ...BREAKDOWN_KINDS] as const;

const split = (id: string): [string, string] => {
  const i = id.indexOf(":");
  return i < 0 ? [id, ""] : [id.slice(0, i), id.slice(i + 1)];
};

function figure(kind: string, key: string, rows: readonly SocRow[],
  w: Where): Explanation | undefined {
  if (!(FIGURES as readonly string[]).includes(kind)) return undefined;
  if (key !== "" && !(PLATFORMS as readonly string[]).includes(key)) {
    return undefined;
  }
  const scope = key === "" ? rows : rows.filter((r) => r.platform === key);
  if (scope.length === 0) return undefined;
  const { lang } = w;
  const c: Ctx = { rows: scope, key, w, id: `ins-hub-${kind}${key === ""
    ? "" : `-${key}`}`, subject: key === "" ? say(lang, "t.social")
    : name(key, lang) };
  const hub = hubOf(scope);
  const sums: Record<string, [WordKey, (rs: readonly SocRow[]) => number]> =
    { posts: ["f.posts", (rs) => rs.reduce((n, r) => n + r.posts, 0)],
      reach: ["f.reach", (rs) => rs.reduce((n, r) => n + r.reach, 0)],
      engagements: ["f.engagements", (rs) => rs.reduce((n, r) =>
        n + r.engagements, 0)] };
  const sm = sums[kind];
  if (sm !== undefined) return sumOf(c, sm[0], "x.rule.sum", sm[1]);
  if ((BREAKDOWN_KINDS as readonly string[]).includes(kind)) {
    const k = kind as BreakdownKind;
    if (hub.total.breakdown === null) return undefined;
    return sumOf(c, `h.k.${k}`, "h.x.rule.kind", (rs) =>
      rs.reduce((n, r) => n + (r[k] ?? 0), 0), false,
    (rs) => rs.some((r) => BREAKDOWN_KINDS.some((x) =>
        r[x] !== undefined)), ["h.x.not.nosplit"]);
  }
  switch (kind) {
    case "followers": return followers(c);
    case "growth": return growth(c);
    case "spend": return sumOf(c, "f.spend", "x.rule.sum", (rs) =>
      rs.reduce((n, r) => n + (r.spendFils ?? 0), 0), true);
    case "rate": return rateOf(c);
    case "best-post": return bestPost(c);
    case "best-hour": return bestHour(c);
    case "trend": return trend(c);
    case "most-active": return leaders(c, hub, "active");
    default: return leaders(c, hub, "engaged");
  }
}

/** The explanation of one hub figure or sentence, or undefined when
 * the rows (of that platform) are empty or the id is unknown. */
export function explainHub(id: string, rows: readonly SocRow[],
  w: Where): Explanation | undefined {
  if (rows.length === 0) return undefined;
  const [kind, key] = split(id);
  if (kind !== "reading") return figure(kind, key, rows, w);
  const hub = hubOf(rows);
  const [a, b] = split(key);
  if (a === "platform") {
    const p = hub.platforms.find((x) => x.platform === b);
    const line = p === undefined ? null : platformReading(p, hub, w.lang);
    if (p === undefined || line === null) return undefined;
    const ex = figure(p.followerGrowth === null
      ? topKind(p)?.kind ?? "engagements" : "growth", b, rows, w);
    return ex === undefined ? undefined : { ...ex,
      id: `ins-hub-reading-platform-${b}`, title: line };
  }
  const entry = readingEntries(hub, w.lang).find((r) => r.id === key);
  if (entry === undefined) return undefined;
  const ex = figure(entry.id, "", rows, w);
  return ex === undefined ? undefined : { ...ex,
    id: `ins-hub-reading-${entry.id}`, title: entry.text };
}
