import type { Platform, SocRow } from "./model";

/**
 * STUB (the hub-calc agent replaces this file, keeping the exports).
 * The simple figures for the module's main dashboard and each platform
 * page. Pure: no clock, no screen.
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

export function hubOf(_rows: readonly SocRow[]): Hub {
  return { empty: true, from: "", to: "", platforms: [], mostActive: null,
    mostEngaged: null, weeks: [],
    total: { followers: null, followerChange: null, followerGrowth: null,
      posts: 0, reach: 0, engagements: 0, breakdown: null, rate: null,
      spendFils: 0, bestPost: null, bestHour: null, trend: null } };
}

/** The platform's slice of a hub, or null when it has no rows. */
export const platformOf = (h: Hub, p: Platform): PlatformHub | null =>
  h.platforms.find((x) => x.platform === p) ?? null;
