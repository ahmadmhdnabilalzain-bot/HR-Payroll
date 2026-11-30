import { rate, weekStart } from "./calc";
import type { Platform, SocRow } from "./model";

/**
 * The simple figures for the module's main dashboard and each platform
 * page. Pure: no clock, no screen; every window hangs on the last day
 * of the data. A figure that cannot be worked out is null, never NaN.
 */
export interface BreakdownTotals {
  likes: number;
  comments: number;
  shares: number;
  saves: number;
  clicks: number;
}

export interface PlatformHub {
  platform: Platform;
  followers: number | null;
  /** Last reading minus first reading; null with fewer than two. */
  followerChange: number | null;
  /** followerChange over the first reading, 0..1 style ratio, or null. */
  followerGrowth: number | null;
  posts: number;
  reach: number;
  engagements: number;
  /** null when no line of the platform gave the split. */
  breakdown: BreakdownTotals | null;
  rate: number | null;
  spendFils: number;
  bestPost: { post: string; date: string; engagements: number;
    reach: number } | null;
  /** The hour of day whose posts average the most engagements. */
  bestHour: number | null;
  /** Engagements in the last 4 weeks of the data against the 4 before
   * (change as a ratio, e.g. 0.12); null with too little earlier data. */
  trend: number | null;
}

export interface Hub {
  empty: boolean;
  from: string;
  to: string;
  total: Omit<PlatformHub, "platform" | "bestPost"> & {
    bestPost: (PlatformHub["bestPost"] & { platform: Platform }) | null };
  platforms: PlatformHub[];
  /** Most posts in the period. */
  mostActive: Platform | null;
  /** Highest engagement rate in the period. */
  mostEngaged: Platform | null;
  weeks: { start: string; reach: number; engagements: number }[];
}

const DAY = 86400000;
const stamp = (iso: string): number => Date.UTC(Number(iso.slice(0, 4)),
  Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)));
const isoOf = (t: number): string => new Date(t).toISOString().slice(0, 10);

export const BREAKDOWN_KINDS =
  ["likes", "comments", "shares", "saves", "clicks"] as const;
export type BreakdownKind = (typeof BREAKDOWN_KINDS)[number];

/** Oldest day first; rows of one day keep the order they came in. */
export const byDate = (rows: readonly SocRow[]): SocRow[] =>
  rows.map((r, i) => ({ r, i })).sort((a, b) =>
    a.r.date.localeCompare(b.r.date) || a.i - b.i).map((x) => x.r);

const sum = (rows: readonly SocRow[], f: (r: SocRow) => number): number =>
  rows.reduce((n, r) => n + f(r), 0);

/** First and last follower reading of the rows (oldest day first). */
export function followerSpan(rows: readonly SocRow[])
  : { first: number; last: number; count: number } | null {
  const f = byDate(rows).flatMap((r) => r.followers === null ? []
    : [r.followers]);
  const first = f[0];
  const last = f[f.length - 1];
  return first === undefined || last === undefined ? null
    : { first, last, count: f.length };
}

/** The split totals; null when no row carries any part of the split. */
export function breakdownOf(rows: readonly SocRow[]): BreakdownTotals | null {
  const has = rows.some((r) => BREAKDOWN_KINDS.some((k) =>
    r[k] !== undefined));
  if (!has) return null;
  const t = (k: BreakdownKind): number => sum(rows, (r) => r[k] ?? 0);
  return { likes: t("likes"), comments: t("comments"),
    shares: t("shares"), saves: t("saves"), clicks: t("clicks") };
}

const titled = (rows: readonly SocRow[]): SocRow[] =>
  rows.filter((r) => r.post.trim() !== "");

/** The post (a row with a title) with the most engagements; ties go to
 * the earlier day, then the title. */
export function bestPostOf(rows: readonly SocRow[]): SocRow | null {
  const t = titled(rows).sort((a, b) =>
    b.engagements - a.engagements || a.date.localeCompare(b.date) ||
    a.post.localeCompare(b.post));
  return t[0] ?? null;
}

export interface HourStat { hour: number; posts: number;
  engagements: number }

/** Per hour of day: the rows that carry it and their engagements. */
export function hourStats(rows: readonly SocRow[]): HourStat[] {
  const m = new Map<number, HourStat>();
  for (const r of rows) {
    if (r.hour === undefined || !Number.isInteger(r.hour)) continue;
    const c = m.get(r.hour) ?? { hour: r.hour, posts: 0, engagements: 0 };
    m.set(r.hour, { hour: r.hour, posts: c.posts + 1,
      engagements: c.engagements + r.engagements });
  }
  return [...m.values()].sort((a, b) => a.hour - b.hour);
}

/** The hour with the highest average; a tie goes to the earlier hour. */
export function bestHourOf(rows: readonly SocRow[]): number | null {
  let best: HourStat | null = null;
  for (const h of hourStats(rows)) {
    if (best === null || h.engagements * best.posts >
      best.engagements * h.posts) best = h;
  }
  return best === null ? null : best.hour;
}

export interface TrendParts { to: string; lastFrom: string;
  beforeFrom: string; beforeTo: string; last: number; before: number;
  /** True when the earlier window starts on or after the first day. */
  covered: boolean }

/** The last 28 days of the data against the 28 before, hung on the
 * last data day (never the clock). */
export function trendParts(rows: readonly SocRow[]): TrendParts | null {
  if (rows.length === 0) return null;
  const days = rows.map((r) => stamp(r.date));
  const to = Math.max(...days);
  const first = Math.min(...days);
  const lastFrom = to - 27 * DAY;
  const beforeTo = to - 28 * DAY;
  const beforeFrom = to - 55 * DAY;
  const within = (a: number, b: number): number => sum(rows, (r) => {
    const d = stamp(r.date);
    return d >= a && d <= b ? r.engagements : 0;
  });
  return { to: isoOf(to), lastFrom: isoOf(lastFrom),
    beforeFrom: isoOf(beforeFrom), beforeTo: isoOf(beforeTo),
    last: within(lastFrom, to), before: within(beforeFrom, beforeTo),
    covered: beforeFrom >= first };
}

export function trendOf(rows: readonly SocRow[]): number | null {
  const t = trendParts(rows);
  if (t === null || !t.covered || t.before <= 0) return null;
  return (t.last - t.before) / t.before;
}

type Common = Omit<PlatformHub, "platform" | "followers" | "followerChange"
  | "followerGrowth" | "bestPost">;

function common(rows: readonly SocRow[]): Common {
  const reach = sum(rows, (r) => r.reach);
  const engagements = sum(rows, (r) => r.engagements);
  return { posts: sum(rows, (r) => r.posts), reach, engagements,
    breakdown: breakdownOf(rows), rate: rate(engagements, reach),
    spendFils: sum(rows, (r) => r.spendFils ?? 0),
    bestHour: bestHourOf(rows), trend: trendOf(rows) };
}

const bestOf = (rows: readonly SocRow[]): PlatformHub["bestPost"] => {
  const b = bestPostOf(rows);
  return b === null ? null : { post: b.post, date: b.date,
    engagements: b.engagements, reach: b.reach };
};

const ratio = (change: number, first: number): number | null =>
  first > 0 ? change / first : null;

function sliceOf(platform: Platform, rows: readonly SocRow[]): PlatformHub {
  const span = followerSpan(rows);
  const change = span === null || span.count < 2 ? null
    : span.last - span.first;
  return { platform, followers: span === null ? null : span.last,
    followerChange: change,
    followerGrowth: change === null || span === null ? null
      : ratio(change, span.first),
    ...common(rows), bestPost: bestOf(rows) };
}

/** Every Monday from the first week to the last, gaps included. */
function weeksOf(rows: readonly SocRow[]): Hub["weeks"] {
  const wk = new Map<string, { reach: number; engagements: number }>();
  for (const r of rows) {
    const w = weekStart(r.date);
    const c = wk.get(w) ?? { reach: 0, engagements: 0 };
    wk.set(w, { reach: c.reach + r.reach,
      engagements: c.engagements + r.engagements });
  }
  const keys = [...wk.keys()].sort();
  const a = keys[0];
  const b = keys[keys.length - 1];
  if (a === undefined || b === undefined) return [];
  const out: Hub["weeks"] = [];
  for (let t = stamp(a); t <= stamp(b); t += 7 * DAY) {
    const start = isoOf(t);
    out.push({ start, ...(wk.get(start) ?? { reach: 0, engagements: 0 }) });
  }
  return out;
}

const EMPTY_TOTAL: Hub["total"] = { followers: null, followerChange: null,
  followerGrowth: null, posts: 0, reach: 0, engagements: 0,
  breakdown: null, rate: null, spendFils: 0, bestPost: null,
  bestHour: null, trend: null };

export function hubOf(rows: readonly SocRow[]): Hub {
  if (rows.length === 0) {
    return { empty: true, from: "", to: "", platforms: [],
      mostActive: null, mostEngaged: null, weeks: [],
      total: { ...EMPTY_TOTAL } };
  }
  const sorted = byDate(rows);
  const by = new Map<Platform, SocRow[]>();
  for (const r of sorted) by.set(r.platform, [...(by.get(r.platform) ?? []),
    r]);
  const platforms = [...by.entries()].map(([p, rs]) => sliceOf(p, rs))
    .sort((a, b) => b.reach - a.reach || a.platform.localeCompare(b.platform));
  const withF = platforms.filter((p) => p.followers !== null);
  const withC = platforms.filter((p) => p.followerChange !== null);
  const change = withC.length === 0 ? null
    : withC.reduce((n, p) => n + (p.followerChange ?? 0), 0);
  const firsts = withC.reduce((n, p) => n + (followerSpan(
    by.get(p.platform) ?? [])?.first ?? 0), 0);
  const top = bestPostOf(sorted);
  const total: Hub["total"] = { ...common(sorted),
    followers: withF.length === 0 ? null
      : withF.reduce((n, p) => n + (p.followers ?? 0), 0),
    followerChange: change,
    followerGrowth: change === null ? null : ratio(change, firsts),
    bestPost: top === null ? null : { post: top.post, date: top.date,
      engagements: top.engagements, reach: top.reach,
      platform: top.platform } };
  const active = [...platforms].sort((a, b) => b.posts - a.posts ||
    b.reach - a.reach || a.platform.localeCompare(b.platform))[0];
  const engaged = platforms.filter((p) => p.rate !== null).sort((a, b) =>
    (b.rate ?? 0) - (a.rate ?? 0) || b.reach - a.reach ||
    a.platform.localeCompare(b.platform))[0];
  return { empty: false, from: sorted[0]?.date ?? "",
    to: sorted[sorted.length - 1]?.date ?? "", total, platforms,
    mostActive: active !== undefined && active.posts > 0
      ? active.platform : null,
    mostEngaged: engaged?.platform ?? null, weeks: weeksOf(sorted) };
}

/** The platform's slice of a hub, or null when it has no rows. */
export const platformOf = (h: Hub, p: Platform): PlatformHub | null =>
  h.platforms.find((x) => x.platform === p) ?? null;
