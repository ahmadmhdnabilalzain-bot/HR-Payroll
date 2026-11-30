import { calcWebsite, rate, type WebCalc } from "./calc";
import type { WebRow } from "./model";

/**
 * The website module's figures: the dashboard's visits, visitors,
 * sources, pages, devices and countries come from calcWebsite (one
 * source of truth); this adds applications (the rows' conversions).
 * Applications are null, never 0, when no row carries a conversions
 * figure. The change compares the last 28 days of data with the 28
 * days before, anchored on the last data day. Pure: no clock.
 */
const DAY = 86400000;
const WINDOW = 28;
const stamp = (iso: string): number => Date.UTC(Number(iso.slice(0, 4)),
  Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)));
const addDays = (iso: string, n: number): string =>
  new Date(stamp(iso) + n * DAY).toISOString().slice(0, 10);

export interface SiteSlice {
  key: string;
  count: number;
  share: number;
  /** Null when no row of this slice carries a conversions figure. */
  applications: number | null;
}

export interface SitePage extends SiteSlice {
  /** Applications over visits; null when applications are null. */
  rate: number | null;
}

export interface SiteCalc {
  empty: boolean;
  from: string;
  to: string;
  rows: number;
  visits: number;
  unique: number;
  applications: number | null;
  applicationsRate: number | null;
  trend: { visits: number | null; applications: number | null };
  sources: SiteSlice[];
  pages: SiteSlice[];
  topConverting: SitePage[];
  devices: SiteSlice[];
  countries: SiteSlice[];
  weeks: WebCalc["weeks"];
}

/** The last and the earlier 28-day windows, ends included. */
export interface Windows {
  cur: { from: string; to: string };
  prev: { from: string; to: string };
  /** True when the data reaches back to the start of the earlier window. */
  enough: boolean;
}

export function windowsOf(rows: readonly WebRow[]): Windows | null {
  if (rows.length === 0) return null;
  const dates = rows.map((r) => r.date).sort();
  const from = dates[0] ?? "";
  const to = dates[dates.length - 1] ?? "";
  const cur = { from: addDays(to, 1 - WINDOW), to };
  const prev = { from: addDays(to, 1 - 2 * WINDOW),
    to: addDays(to, -WINDOW) };
  return { cur, prev, enough: from <= prev.from };
}

export const inWindow = (rows: readonly WebRow[],
  w: { from: string; to: string }): WebRow[] =>
  rows.filter((r) => r.date >= w.from && r.date <= w.to);

/** Applications of some rows: null when none carries a figure. */
export function applicationsOf(rows: readonly WebRow[]): number | null {
  let any = false;
  let n = 0;
  for (const r of rows) {
    if (r.conversions === undefined) continue;
    any = true;
    n += r.conversions;
  }
  return any ? n : null;
}

/** The change as a ratio (0.08 is up 8%); null for a zero before. */
export const changeOf = (cur: number | null, prev: number | null)
  : number | null => cur === null || prev === null || prev <= 0 ? null
  : (cur - prev) / prev;

function withApps(rows: readonly WebRow[], key: (r: WebRow) => string,
  base: { key: string; count: number; share: number }[]): SiteSlice[] {
  return base.map((b) => ({ ...b,
    applications: applicationsOf(rows.filter((r) => key(r) === b.key)) }));
}

export function siteOf(rows: readonly WebRow[]): SiteCalc {
  const c = calcWebsite(rows);
  if (c.empty) {
    return { empty: true, from: "", to: "", rows: 0, visits: 0, unique: 0,
      applications: null, applicationsRate: null,
      trend: { visits: null, applications: null }, sources: [], pages: [],
      topConverting: [], devices: [], countries: [], weeks: [] };
  }
  const applications = applicationsOf(rows);
  const w = windowsOf(rows);
  let trend: SiteCalc["trend"] = { visits: null, applications: null };
  if (w !== null && w.enough) {
    const cur = inWindow(rows, w.cur);
    const prev = inWindow(rows, w.prev);
    const sum = (x: WebRow[]): number => x.reduce((n, r) => n + r.visits, 0);
    trend = { visits: changeOf(sum(cur), sum(prev)),
      applications: changeOf(applicationsOf(cur), applicationsOf(prev)) };
  }
  // Every page, not only the first ten, so the converting list is true.
  const perPage = new Map<string, number>();
  for (const r of rows) {
    perPage.set(r.page, (perPage.get(r.page) ?? 0) + r.visits);
  }
  const topConverting: SitePage[] = [...perPage.entries()].flatMap(
    ([key, count]) => {
      const apps = applicationsOf(rows.filter((r) => r.page === key));
      return apps === null || apps <= 0 ? []
        : [{ key, count, share: rate(count, c.visits) ?? 0,
          applications: apps, rate: rate(apps, count) }];
    }).sort((a, b) => (b.applications ?? 0) - (a.applications ?? 0) ||
    a.key.localeCompare(b.key)).slice(0, 5);
  return { empty: false, from: c.from, to: c.to, rows: c.rows,
    visits: c.visits, unique: c.unique, applications,
    applicationsRate: applications === null ? null
      : rate(applications, c.visits), trend,
    sources: withApps(rows, (r) => r.source, c.sources),
    pages: withApps(rows, (r) => r.page, c.pages),
    topConverting,
    devices: withApps(rows, (r) => r.device, c.devices),
    countries: withApps(rows, (r) => r.country, c.countries),
    weeks: c.weeks };
}

/** Applications by source, most first (those that have a figure). */
export const appsBySource = (site: SiteCalc): SiteSlice[] =>
  site.sources.filter((x) => x.applications !== null)
    .sort((a, b) => (b.applications ?? 0) - (a.applications ?? 0) ||
      a.key.localeCompare(b.key));
