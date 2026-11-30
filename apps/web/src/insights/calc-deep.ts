import { calcSocial, calcWebsite, rate } from "./calc";
import { PLATFORMS, type SocRow, type WebRow } from "./model";

/**
 * The five analysis pages' figures, worked out from the rows and
 * nothing else. Pure: no clock (a period is anchored on the last day
 * IN THE DATA), no screen. A total is the sum of its rows; a share is a
 * part over the whole; a figure that cannot be worked out is null and
 * never 0 or NaN.
 */

const DAY = 86400000;
const stamp = (iso: string): number => Date.UTC(Number(iso.slice(0, 4)),
  Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)));
export const addDays = (iso: string, n: number): string =>
  new Date(stamp(iso) + n * DAY).toISOString().slice(0, 10);

export type Preset = "all" | "4w" | "lw";
export interface Range { from: string; to: string }
export interface Periods {
  a: Range | null;
  b: Range | null;
  /** True when the data reaches back to the start of period B. */
  enough: boolean;
}

/** `all`: the whole data. `lw`: the last 7 data days against the 7
 * before. `4w`: the last 28 against the 28 before. */
export function periodRange(rows: readonly { date: string }[],
  preset: Preset): Periods {
  if (rows.length === 0) return { a: null, b: null, enough: false };
  let min = rows[0]?.date ?? "";
  let max = min;
  for (const r of rows) {
    if (r.date < min) min = r.date;
    if (r.date > max) max = r.date;
  }
  if (preset === "all") return { a: { from: min, to: max }, b: null,
    enough: false };
  const len = preset === "lw" ? 7 : 28;
  const b = { from: addDays(max, 1 - 2 * len), to: addDays(max, -len) };
  return { a: { from: addDays(max, 1 - len), to: max }, b,
    enough: min <= b.from };
}

export const inRange = <R extends { date: string }>(rows: readonly R[],
  r: Range | null): R[] => r === null ? []
  : rows.filter((x) => x.date >= r.from && x.date <= r.to);

export const presetOf = (v: string | undefined,
  allowed: readonly Preset[], fallback: Preset): Preset =>
  allowed.find((p) => p === v) ?? fallback;

const diff = (a: number | null, b: number | null): number | null =>
  a === null || b === null ? null : a - b;
const pctOf = (a: number | null, b: number | null): number | null =>
  a === null || b === null || b === 0 ? null : (a - b) / b;
const sum = <R>(rows: readonly R[], f: (r: R) => number): number =>
  rows.reduce((n, r) => n + f(r), 0);
const hasConv = (rows: readonly WebRow[]): boolean =>
  rows.some((r) => r.conversions !== undefined);
const apps = (rows: readonly WebRow[]): number | null => hasConv(rows)
  ? sum(rows, (r) => r.conversions ?? 0) : null;

/* ---------------------------------------------------------- 1 */

export interface AcqSource {
  key: string;
  visits: number;
  unique: number;
  share: number;
  applications: number | null;
  convRate: number | null;
  prevVisits: number | null;
  change: number | null;
  changePct: number | null;
}

export interface AcqCalc {
  empty: boolean;
  preset: Preset;
  a: Range | null;
  b: Range | null;
  enough: boolean;
  visits: number;
  unique: number;
  applications: number | null;
  convRate: number | null;
  prevVisits: number | null;
  change: number | null;
  changePct: number | null;
  sources: AcqSource[];
  weeks: { start: string; visits: number; unique: number }[];
}

export function acquisitionOf(rows: readonly WebRow[], preset: Preset)
  : AcqCalc {
  const p = periodRange(rows, preset);
  const cur = inRange(rows, p.a);
  const prev = p.enough ? inRange(rows, p.b) : null;
  const visits = sum(cur, (r) => r.visits);
  const unique = sum(cur, (r) => r.unique);
  const applications = apps(cur);
  const prevVisits = prev === null ? null : sum(prev, (r) => r.visits);
  const keys = [...new Set(cur.map((r) => r.source))];
  const sources = keys.map((key): AcqSource => {
    const mine = cur.filter((r) => r.source === key);
    const v = sum(mine, (r) => r.visits);
    const pv = prev === null ? null
      : sum(prev.filter((r) => r.source === key), (r) => r.visits);
    const ap = apps(mine) === null ? null : sum(mine,
      (r) => r.conversions ?? 0);
    return { key, visits: v, unique: sum(mine, (r) => r.unique),
      share: rate(v, visits) ?? 0, applications: ap,
      convRate: ap === null ? null : rate(ap, v), prevVisits: pv,
      change: diff(v, pv), changePct: pctOf(v, pv) };
  }).sort((x, y) => y.visits - x.visits || x.key.localeCompare(y.key));
  return { empty: cur.length === 0, preset, a: p.a, b: p.b,
    enough: p.enough, visits, unique, applications,
    convRate: applications === null ? null : rate(applications, visits),
    prevVisits, change: diff(visits, prevVisits),
    changePct: pctOf(visits, prevVisits), sources,
    weeks: calcWebsite(cur).weeks };
}

/* ---------------------------------------------------------- 2 */

export interface CampaignLine {
  /** "" is the group of lines that name no campaign. */
  key: string;
  visits: number;
  unique: number;
  applications: number | null;
  convRate: number | null;
  posts: number;
  reach: number;
  engagements: number;
  rate: number | null;
  spendFils: number;
}

export interface CampaignsCalc {
  empty: boolean;
  lines: CampaignLine[];
  total: CampaignLine;
}

const campaignKey = (c: string | undefined): string => (c ?? "").trim();

export function campaignsOf(web: readonly WebRow[],
  soc: readonly SocRow[]): CampaignsCalc {
  const conv = hasConv(web);
  const line = (key: string, w: readonly WebRow[], s: readonly SocRow[])
    : CampaignLine => {
    const visits = sum(w, (r) => r.visits);
    const ap = conv ? sum(w, (r) => r.conversions ?? 0) : null;
    const reach = sum(s, (r) => r.reach);
    const engagements = sum(s, (r) => r.engagements);
    return { key, visits, unique: sum(w, (r) => r.unique),
      applications: ap, convRate: ap === null ? null : rate(ap, visits),
      posts: sum(s, (r) => r.posts), reach, engagements,
      rate: rate(engagements, reach),
      spendFils: sum(s, (r) => r.spendFils ?? 0) };
  };
  const keys = [...new Set([...web.map((r) => campaignKey(r.campaign)),
    ...soc.map((r) => campaignKey(r.campaign))])];
  const lines = keys.map((k) => line(k,
    web.filter((r) => campaignKey(r.campaign) === k),
    soc.filter((r) => campaignKey(r.campaign) === k)))
    .sort((x, y) => (x.key === "" ? 1 : 0) - (y.key === "" ? 1 : 0) ||
      y.visits - x.visits || y.reach - x.reach ||
      x.key.localeCompare(y.key));
  return { empty: lines.length === 0, lines, total: line("", web, soc) };
}

/* ---------------------------------------------------------- 3 */

export type StepId = "visits" | "careers" | "job" | "apps";

export interface FunnelStep {
  id: StepId;
  count: number | null;
  /** This step over the step before it; null for the first step or
   * when either figure is not computed. */
  stepRate: number | null;
  /** What fell away since the step before. */
  dropOff: number | null;
  dropRate: number | null;
}

export interface SocialStep {
  id: "reach" | "eng" | "gain";
  count: number | null;
  stepRate: number | null;
  dropOff: number | null;
}

export interface FunnelCalc {
  empty: boolean;
  web: FunnelStep[];
  social: SocialStep[];
  socialEmpty: boolean;
}

export const CAREERS = "/careers";
export const JOB = "/careers/";

export function funnelOf(web: readonly WebRow[], soc: readonly SocRow[])
  : FunnelCalc {
  const counts: [StepId, number | null][] = web.length === 0 ? [] : [
    ["visits", sum(web, (r) => r.visits)],
    ["careers", sum(web.filter((r) => r.page.startsWith(CAREERS)),
      (r) => r.visits)],
    ["job", sum(web.filter((r) => r.page.startsWith(JOB)),
      (r) => r.visits)],
    ["apps", apps(web)]];
  const steps = counts.map(([id, count], i): FunnelStep => {
    const before = i === 0 ? null : counts[i - 1]?.[1] ?? null;
    const ok = count !== null && before !== null;
    return { id, count,
      stepRate: ok ? rate(count, before) : null,
      dropOff: ok ? Math.max(0, before - count) : null,
      dropRate: ok && before > 0 ? Math.max(0, 1 - count / before)
        : null };
  });
  const c = calcSocial(soc);
  const gain = c.empty ? null : c.followerChange;
  const sc: ["reach" | "eng" | "gain", number | null][] = c.empty ? [] : [
    ["reach", c.reach], ["eng", c.engagements], ["gain", gain]];
  const social = sc.map(([id, count], i): SocialStep => {
    const before = i === 0 ? null : sc[i - 1]?.[1] ?? null;
    const ok = count !== null && before !== null && count >= 0;
    return { id, count, stepRate: ok ? rate(count, before) : null,
      dropOff: ok ? Math.max(0, before - count) : null };
  });
  return { empty: web.length === 0, web: steps, social,
    socialEmpty: c.empty };
}

/* ---------------------------------------------------------- 4 */

export type SortKey = "reach" | "engagements" | "rate";
export const SORTS: readonly SortKey[] = ["reach", "engagements", "rate"];

export interface PageLine {
  page: string;
  visits: number;
  share: number;
  applications: number | null;
  convRate: number | null;
}

export interface PostLine {
  post: string;
  platform: string;
  date: string;
  reach: number;
  engagements: number;
  rate: number | null;
}

export interface ContentCalc {
  pages: PageLine[];
  posts: PostLine[];
  visits: number;
}

export const platformOf = (v: string | undefined): string =>
  PLATFORMS.find((p) => p === v) ?? "all";
export const sortOf = (v: string | undefined): SortKey =>
  SORTS.find((p) => p === v) ?? "reach";

export function contentOf(web: readonly WebRow[], soc: readonly SocRow[],
  pf: string, sort: SortKey): ContentCalc {
  const visits = sum(web, (r) => r.visits);
  const conv = hasConv(web);
  const pages = [...new Set(web.map((r) => r.page))].map((page) => {
    const mine = web.filter((r) => r.page === page);
    const v = sum(mine, (r) => r.visits);
    const ap = conv ? sum(mine, (r) => r.conversions ?? 0) : null;
    return { page, visits: v, share: rate(v, visits) ?? 0,
      applications: ap, convRate: ap === null ? null : rate(ap, v) };
  }).sort((x, y) => y.visits - x.visits || x.page.localeCompare(y.page));
  const key = (p: PostLine): number | null => sort === "rate" ? p.rate
    : sort === "reach" ? p.reach : p.engagements;
  const posts = soc.filter((r) => r.post !== "" &&
    (pf === "all" || r.platform === pf)).map((r): PostLine => ({
    post: r.post, platform: r.platform, date: r.date, reach: r.reach,
    engagements: r.engagements, rate: rate(r.engagements, r.reach) }))
    .sort((x, y) => (key(y) ?? -1) - (key(x) ?? -1) ||
      x.date.localeCompare(y.date) || x.post.localeCompare(y.post));
  return { pages, posts, visits };
}

/* ---------------------------------------------------------- 5 */

export interface Metric {
  key: string;
  kind: "count" | "rate";
  a: number | null;
  b: number | null;
  change: number | null;
  pct: number | null;
}

export interface CompareSide {
  empty: boolean;
  a: Range | null;
  b: Range | null;
  enough: boolean;
  metrics: Metric[];
}

export interface CompareCalc { web: CompareSide; soc: CompareSide }

function metric(key: string, kind: "count" | "rate", a: number | null,
  b: number | null, enough: boolean): Metric {
  const bb = enough ? b : null;
  return { key, kind, a, b: bb, change: diff(a, bb), pct: pctOf(a, bb) };
}

export function compareOf(web: readonly WebRow[], soc: readonly SocRow[],
  preset: Preset): CompareCalc {
  const w = periodRange(web, preset);
  const wa = inRange(web, w.a);
  const wb = inRange(web, w.b);
  const s = periodRange(soc, preset);
  const sa = calcSocial(inRange(soc, s.a));
  const sb = calcSocial(inRange(soc, s.b));
  const wm = (k: string, f: (r: readonly WebRow[]) => number | null) =>
    metric(k, "count", f(wa), f(wb), w.enough);
  return {
    web: { empty: web.length === 0, a: w.a, b: w.b, enough: w.enough,
      metrics: web.length === 0 ? [] : [
        wm("visits", (r) => sum(r, (x) => x.visits)),
        wm("unique", (r) => sum(r, (x) => x.unique)),
        wm("apps", apps)] },
    soc: { empty: soc.length === 0, a: s.a, b: s.b, enough: s.enough,
      metrics: soc.length === 0 ? [] : [
        metric("reach", "count", sa.reach, sb.reach, s.enough),
        metric("eng", "count", sa.engagements, sb.engagements, s.enough),
        metric("rate", "rate", sa.rate, sb.rate, s.enough),
        metric("posts", "count", sa.posts, sb.posts, s.enough),
        metric("gain", "count", sa.followerChange, sb.followerChange,
          s.enough)] } };
}
