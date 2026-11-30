import type { SocRow, WebRow } from "./model";

/**
 * Every figure on the two dashboards, worked out from the rows and
 * nothing else. Pure: no clock, no screen. A total is the sum of its
 * rows; a rate is a count over a count and sits between 0 and 1 (the
 * reader refuses a line whose engagements exceed its reach, or whose
 * unique visitors exceed its visits); empty data gives empty results,
 * never a division by zero.
 */

const DAY = 86400000;
const stamp = (iso: string): number => Date.UTC(Number(iso.slice(0, 4)),
  Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)));
const isoOf = (t: number): string => new Date(t).toISOString().slice(0, 10);

/** The Monday of the week a day is in. */
export function weekStart(iso: string): string {
  const t = stamp(iso);
  const dow = (new Date(t).getUTCDay() + 6) % 7;
  return isoOf(t - dow * DAY);
}

/** Every Monday from the first week to the last, gaps included. */
function weeksBetween(a: string, b: string): string[] {
  const out: string[] = [];
  for (let t = stamp(a); t <= stamp(b); t += 7 * DAY) out.push(isoOf(t));
  return out;
}

export const rate = (num: number, den: number): number | null =>
  den <= 0 ? null : Math.min(1, Math.max(0, num / den));

export interface Slice { key: string; count: number; share: number }

function slices(map: Map<string, number>, total: number, top?: number)
  : Slice[] {
  const all = [...map.entries()].filter(([k]) => k !== "")
    .map(([key, count]) => ({ key, count, share: rate(count, total) ?? 0 }))
    .sort((x, y) => y.count - x.count || x.key.localeCompare(y.key));
  return top === undefined ? all : all.slice(0, top);
}

const add = (m: Map<string, number>, k: string, n: number): void => {
  m.set(k, (m.get(k) ?? 0) + n);
};

export interface WebCalc {
  empty: boolean;
  from: string;
  to: string;
  rows: number;
  visits: number;
  unique: number;
  /** Visits to the week before the last, as a signed whole-number change. */
  lastWeekChange: number | null;
  sources: Slice[];
  pages: Slice[];
  devices: Slice[];
  countries: Slice[];
  weeks: { start: string; visits: number; unique: number }[];
}

export function calcWebsite(rows: readonly WebRow[]): WebCalc {
  if (rows.length === 0) {
    return { empty: true, from: "", to: "", rows: 0, visits: 0, unique: 0,
      lastWeekChange: null, sources: [], pages: [], devices: [],
      countries: [], weeks: [] };
  }
  const dates = rows.map((r) => r.date).sort();
  const from = dates[0] ?? "";
  const to = dates[dates.length - 1] ?? "";
  const src = new Map<string, number>();
  const pg = new Map<string, number>();
  const dev = new Map<string, number>();
  const ctry = new Map<string, number>();
  const wk = new Map<string, { visits: number; unique: number }>();
  let visits = 0;
  let unique = 0;
  for (const r of rows) {
    visits += r.visits;
    unique += r.unique;
    add(src, r.source, r.visits);
    add(pg, r.page, r.visits);
    add(dev, r.device, r.visits);
    add(ctry, r.country, r.visits);
    const w = weekStart(r.date);
    const cur = wk.get(w) ?? { visits: 0, unique: 0 };
    wk.set(w, { visits: cur.visits + r.visits,
      unique: cur.unique + r.unique });
  }
  const weeks = weeksBetween(weekStart(from), weekStart(to)).map((start) =>
    ({ start, ...(wk.get(start) ?? { visits: 0, unique: 0 }) }));
  const last = weeks[weeks.length - 1];
  const prev = weeks[weeks.length - 2];
  return { empty: false, from, to, rows: rows.length, visits, unique,
    lastWeekChange: last === undefined || prev === undefined ? null
      : last.visits - prev.visits,
    sources: slices(src, visits), pages: slices(pg, visits, 10),
    devices: slices(dev, visits), countries: slices(ctry, visits, 10),
    weeks };
}

export interface PlatformCalc {
  platform: string;
  followers: number | null;
  followerChange: number | null;
  posts: number;
  reach: number;
  engagements: number;
  rate: number | null;
  spendFils: number;
}

export interface TopPost {
  post: string;
  platform: string;
  date: string;
  reach: number;
  engagements: number;
  rate: number | null;
}

export interface SocCalc {
  empty: boolean;
  from: string;
  to: string;
  rows: number;
  /** Latest followers of each platform, added up. */
  followers: number;
  followerChange: number | null;
  posts: number;
  reach: number;
  engagements: number;
  rate: number | null;
  spendFils: number;
  platforms: PlatformCalc[];
  topPosts: TopPost[];
  weeks: { start: string; reach: number; engagements: number }[];
}

export function calcSocial(rows: readonly SocRow[]): SocCalc {
  if (rows.length === 0) {
    return { empty: true, from: "", to: "", rows: 0, followers: 0,
      followerChange: null, posts: 0, reach: 0, engagements: 0,
      rate: null, spendFils: 0, platforms: [], topPosts: [], weeks: [] };
  }
  const sorted = rows.map((r, i) => ({ r, i })).sort((a, b) =>
    a.r.date.localeCompare(b.r.date) || a.i - b.i).map((x) => x.r);
  const from = sorted[0]?.date ?? "";
  const to = sorted[sorted.length - 1]?.date ?? "";
  const by = new Map<string, SocRow[]>();
  const wk = new Map<string, { reach: number; engagements: number }>();
  for (const r of sorted) {
    by.set(r.platform, [...(by.get(r.platform) ?? []), r]);
    const w = weekStart(r.date);
    const cur = wk.get(w) ?? { reach: 0, engagements: 0 };
    wk.set(w, { reach: cur.reach + r.reach,
      engagements: cur.engagements + r.engagements });
  }
  const platforms: PlatformCalc[] = [...by.entries()].map(([platform, rs]) => {
    const f = rs.filter((r) => r.followers !== null);
    const first = f[0]?.followers ?? null;
    const lastF = f[f.length - 1]?.followers ?? null;
    const reach = rs.reduce((n, r) => n + r.reach, 0);
    const engagements = rs.reduce((n, r) => n + r.engagements, 0);
    return { platform, followers: lastF,
      followerChange: f.length < 2 || first === null || lastF === null
        ? null : lastF - first,
      posts: rs.reduce((n, r) => n + r.posts, 0), reach, engagements,
      rate: rate(engagements, reach),
      spendFils: rs.reduce((n, r) => n + (r.spendFils ?? 0), 0) };
  }).sort((a, b) => b.reach - a.reach || a.platform.localeCompare(b.platform));
  const reach = platforms.reduce((n, p) => n + p.reach, 0);
  const engagements = platforms.reduce((n, p) => n + p.engagements, 0);
  const withF = platforms.filter((p) => p.followers !== null);
  const changes = platforms.filter((p) => p.followerChange !== null);
  const topPosts = sorted.filter((r) => r.post !== "").map((r) => ({
    post: r.post, platform: r.platform, date: r.date, reach: r.reach,
    engagements: r.engagements, rate: rate(r.engagements, r.reach) }))
    .sort((a, b) => b.engagements - a.engagements ||
      a.date.localeCompare(b.date) || a.post.localeCompare(b.post))
    .slice(0, 5);
  return { empty: false, from, to, rows: rows.length,
    followers: withF.reduce((n, p) => n + (p.followers ?? 0), 0),
    followerChange: changes.length === 0 ? null
      : changes.reduce((n, p) => n + (p.followerChange ?? 0), 0),
    posts: platforms.reduce((n, p) => n + p.posts, 0), reach, engagements,
    rate: rate(engagements, reach),
    spendFils: platforms.reduce((n, p) => n + p.spendFils, 0), platforms,
    topPosts,
    weeks: weeksBetween(weekStart(from), weekStart(to)).map((start) =>
      ({ start, ...(wk.get(start) ?? { reach: 0, engagements: 0 }) })) };
}
