import type { Fils } from "@payroll/engine";
import { count, money, text, type ExplainValue, type Explanation,
  type ExplainRule } from "../components/explain/types";
import { PRODUCT_NAME } from "../brand";
import { formatNumber } from "../i18n/format";
import type { Lang } from "../i18n/types";
import { calcSocial, calcWebsite, rate, weekStart } from "./calc";
import type { SocRow, WebRow } from "./model";
import { postNameIn } from "./seed-names";
import { say, type WordKey } from "./words";

/**
 * The explain drawer's working for every figure: what it is, the rows
 * it was added from, the rule, and what it leaves out. Built from the
 * same rows and the same calc as the screen, so the two agree. Counts
 * add up in steps (the drawer's own sum check holds); a rate shows its
 * division. Text arrives in the reader's language.
 */
export interface Where { source: string; lang: Lang }

const num = (n: number, lang: Lang): string => formatNumber(n, lang);
const cnt = (n: number, lang: Lang): ExplainValue =>
  count(n, num(n, lang));
export const pct = (r: number | null, lang: Lang): string =>
  r === null ? say(lang, "f.noRate")
    : `${num(Math.round(r * 1000) / 10, lang)}%`;

const rule = (lang: Lang, key: WordKey): ExplainRule => ({
  text: say(lang, key), status: "convention", statusLabel: null,
  citation: say(lang, "x.cite", { product: PRODUCT_NAME[lang] }) });

interface SumArgs {
  id: string; title: string; subject: string; summary: string;
  parts: { text: string; n: number }[];
  rows: number; what: string; rules: WordKey[]; w: Where;
  /** For a money total: fils for a part. */
  asMoney?: boolean;
  notComputed?: WordKey[];
}

/** A figure that is the sum of parts: add steps, then the total. */
function sumOf(a: SumArgs): Explanation {
  const { lang } = a.w;
  const total = a.parts.reduce((n, p) => n + p.n, 0);
  const val = (n: number): ExplainValue => a.asMoney === true
    ? money(BigInt(n) as Fils) : cnt(n, lang);
  return { id: a.id, title: a.title, subject: a.subject,
    summary: a.summary, result: { label: a.title, value: val(total) },
    inputs: [{ label: a.title, value: cnt(a.rows, lang),
      from: say(lang, "x.fromRowsOf", { n: num(a.rows, lang),
        source: a.w.source, what: a.what }) }],
    rules: a.rules.map((k) => rule(lang, k)),
    steps: [...a.parts.map((p) => ({ text: p.text, value: val(p.n),
      op: "add" as const })),
    { text: say(lang, "x.step.total"), value: val(total),
      op: "total" as const }],
    notComputed: (a.notComputed ?? ["x.not.people"]).map((k) =>
      say(lang, k)),
    scope: say(lang, "x.scope") };
}

/** A rate or share: a part over a whole, shown as a division. */
function ratioOf(a: { id: string; title: string; subject: string;
  summary: string; num: number; den: number; numLabel: string;
  denLabel: string; rows: number; what: string; rule: WordKey; w: Where })
  : Explanation {
  const { lang } = a.w;
  const r = rate(a.num, a.den);
  const line = say(lang, "x.step.divide", { a: num(a.num, lang),
    b: num(a.den, lang), r: pct(r, lang) });
  return { id: a.id, title: a.title, subject: a.subject,
    summary: a.summary, result: { label: a.title,
      value: text(pct(r, lang)) },
    inputs: [{ label: a.numLabel, value: cnt(a.num, lang),
      from: say(lang, "x.fromRowsOf", { n: num(a.rows, lang),
        source: a.w.source, what: a.what }) },
    { label: a.denLabel, value: cnt(a.den, lang),
      from: say(lang, "x.fromRowsOf", { n: num(a.rows, lang),
        source: a.w.source, what: a.what }) }],
    rules: [rule(lang, a.rule)],
    steps: [{ text: line, value: text(pct(r, lang)) }],
    notComputed: [say(lang, "x.not.people")],
    scope: say(lang, "x.scope") };
}

const weekText = (iso: string, lang: Lang): string =>
  say(lang, "x.step.week", { date: iso });

/** The explanation of one website figure, by the id the screen uses:
 * "visits", "unique", "change", "source:<key>", "page:<path>",
 * "device:<key>", "country:<key>", "week:<monday>". */
export function explainWebsite(id: string, rows: readonly WebRow[],
  w: Where): Explanation | undefined {
  const { lang } = w;
  const c = calcWebsite(rows);
  if (c.empty) return undefined;
  const wk = c.weeks.map((x) => ({ text: weekText(x.start, lang),
    n: x.visits }));
  const subject = say(lang, "t.website");
  if (id === "visits") {
    return sumOf({ id: "ins-web-visits", title: say(lang, "f.visits"),
      subject, summary: say(lang, "x.rule.sum"), parts: wk,
      rows: c.rows, what: say(lang, "f.visits"), rules: ["x.rule.sum"], w });
  }
  if (id === "unique") {
    return sumOf({ id: "ins-web-unique", title: say(lang, "f.unique"),
      subject, summary: say(lang, "x.rule.unique"),
      parts: c.weeks.map((x) => ({ text: weekText(x.start, lang),
        n: x.unique })), rows: c.rows, what: say(lang, "f.unique"),
      rules: ["x.rule.unique", "x.rule.sum"], w });
  }
  if (id === "change") {
    const last = c.weeks[c.weeks.length - 1];
    const prev = c.weeks[c.weeks.length - 2];
    if (last === undefined || prev === undefined) return undefined;
    return sumOf({ id: "ins-web-change", title: say(lang, "f.lastWeek"),
      subject, summary: say(lang, "x.rule.sum"),
      parts: [{ text: weekText(last.start, lang), n: last.visits },
        { text: weekText(prev.start, lang), n: -prev.visits }],
      rows: c.rows, what: say(lang, "f.visits"), rules: ["x.rule.sum"],
      w });
  }
  const [kind, key = ""] = [id.slice(0, id.indexOf(":")),
    id.slice(id.indexOf(":") + 1)];
  if (kind === "week") {
    const x = c.weeks.find((y) => y.start === key);
    if (x === undefined) return undefined;
    const days = rows.filter((r) => weekStart(r.date) === key);
    return sumOf({ id: `ins-web-week-${key}`,
      title: weekText(key, lang), subject, summary: say(lang, "x.rule.sum"),
      parts: [...new Set(days.map((r) => r.date))].sort().map((d) =>
        ({ text: d, n: days.filter((r) => r.date === d)
          .reduce((n, r) => n + r.visits, 0) })),
      rows: days.length, what: weekText(key, lang),
      rules: ["x.rule.sum"], w });
  }
  const pick = (r: WebRow): string => kind === "source" ? r.source
    : kind === "page" ? r.page : kind === "device" ? r.device : r.country;
  if (!["source", "page", "device", "country"].includes(kind)) {
    return undefined;
  }
  const part = rows.filter((r) => pick(r) === key);
  if (part.length === 0) return undefined;
  return ratioOf({ id: `ins-web-${kind}-${key}`, title: key, subject,
    summary: say(lang, "x.rule.share"),
    num: part.reduce((n, r) => n + r.visits, 0), den: c.visits,
    numLabel: say(lang, "f.visits"), denLabel: say(lang, "x.sum.visits"),
    rows: part.length, what: key, rule: "x.rule.share", w });
}

/** The explanation of one social figure: "followers", "followerChange",
 * "posts", "reach", "engagements", "rate", "spend", "rate:<platform>",
 * "post:<n>" (rank in the top posts), "week:<m>". */
export function explainSocial(id: string, rows: readonly SocRow[],
  w: Where): Explanation | undefined {
  const { lang } = w;
  const c = calcSocial(rows);
  if (c.empty) return undefined;
  const subject = say(lang, "t.social");
  const plat = (k: string): string => say(lang,
    `p.${k}` as WordKey);
  const by = (f: (p: (typeof c.platforms)[number]) => number | null) =>
    c.platforms.flatMap((p) => f(p) === null ? []
      : [{ text: plat(p.platform), n: f(p) ?? 0 }]);
  const total = (title: WordKey,
    f: (p: (typeof c.platforms)[number]) => number | null,
    ruleKey: WordKey = "x.rule.sum", asMoney = false): Explanation =>
    sumOf({ id: `ins-soc-${id}`, title: say(lang, title), subject,
      summary: say(lang, ruleKey), parts: by(f), rows: c.rows,
      what: say(lang, title), rules: [ruleKey], w, asMoney,
      notComputed: ["x.not.people", "x.not.platform"] });
  switch (id) {
    case "followers": return total("f.followers",
      (p) => p.followers, "x.rule.followers");
    case "followerChange": return total(
      "f.followerChange", (p) => p.followerChange, "x.rule.followers");
    case "posts": return total("f.posts", (p) => p.posts);
    case "reach": return total("f.reach",
      (p) => p.reach);
    case "engagements": return total("f.engagements",
      (p) => p.engagements);
    case "spend": return total("f.spend",
      (p) => p.spendFils, "x.rule.sum", true);
    case "rate": return ratioOf({ id: "ins-soc-rate",
      title: say(lang, "f.rate"), subject, summary: say(lang, "x.rule.rate"),
      num: c.engagements, den: c.reach, numLabel: say(lang, "f.engagements"),
      denLabel: say(lang, "f.reach"), rows: c.rows,
      what: say(lang, "f.rate"), rule: "x.rule.rate", w });
    default:
  }
  const [kind, key = ""] = [id.slice(0, id.indexOf(":")),
    id.slice(id.indexOf(":") + 1)];
  const p = c.platforms.find((x) => x.platform === key);
  if (kind === "rate" && p !== undefined) {
    return ratioOf({ id: `ins-soc-rate-${key}`, title: plat(key), subject,
      summary: say(lang, "x.rule.rate"), num: p.engagements, den: p.reach,
      numLabel: say(lang, "f.engagements"), denLabel: say(lang, "f.reach"),
      rows: rows.filter((r) => r.platform === key).length, what: plat(key),
      rule: "x.rule.rate", w });
  }
  if (kind === "post") {
    const t = c.topPosts[Number(key)];
    if (t === undefined) return undefined;
    return ratioOf({ id: `ins-soc-post-${key}`, title: postNameIn(t.post, lang),
      subject,
      summary: say(lang, "x.rule.top"), num: t.engagements, den: t.reach,
      numLabel: say(lang, "f.engagements"), denLabel: say(lang, "f.reach"),
      rows: 1, what: t.post, rule: "x.rule.rate", w });
  }
  if (kind === "week") {
    const x = c.weeks.find((y) => y.start === key);
    if (x === undefined) return undefined;
    const days = rows.filter((r) => weekStart(r.date) === key);
    return sumOf({ id: `ins-soc-week-${key}`, title: weekText(key, lang),
      subject, summary: say(lang, "x.rule.sum"),
      parts: c.platforms.map((q) => ({ text: plat(q.platform),
        n: days.filter((r) => r.platform === q.platform)
          .reduce((n, r) => n + r.reach, 0) })), rows: days.length,
      what: weekText(key, lang), rules: ["x.rule.sum"], w });
  }
  return undefined;
}
