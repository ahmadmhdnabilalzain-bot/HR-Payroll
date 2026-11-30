/**
 * Insights (LEDGER 24dc): website and social media figures the client
 * brings in itself (a CSV, or fictional demo data). The data model
 * enforces the company-accounts-only rule: every import names the
 * company's own account that owns the figures, and an import marked as a
 * person's private account, or holding any per-person column, is refused.
 * No scraping, no tracking code, no live call. Pure: no clock, no screen.
 */
import { SEED_ACCOUNT, SEED_BY, SEED_ON } from "./seed-const";

export type DataKind = "website" | "social";

export const TRAFFIC_SOURCES =
  ["direct", "search", "social", "email", "referral", "other"] as const;
export type TrafficSource = (typeof TRAFFIC_SOURCES)[number];

export const PLATFORMS =
  ["linkedin", "instagram", "facebook", "tiktok", "snapchat", "x",
    "youtube", "other"] as const;
export type Platform = (typeof PLATFORMS)[number];

/** One line of a website file: a day, a source, a page. Totals only. */
export interface WebRow {
  date: string;
  source: TrafficSource;
  page: string;
  visits: number;
  unique: number;
  device: string;
  country: string;
  /** The company's own campaign name for this line ("" when none). */
  campaign?: string;
  /** Applications or sign-ups that followed these visits (whole). */
  conversions?: number;
}

/** One line of a social file: a day on one platform, or one post. */
export interface SocRow {
  date: string;
  platform: Platform;
  /** Followers of the company account at the end of that day. */
  followers: number | null;
  posts: number;
  reach: number;
  engagements: number;
  /** A post's title, when the line is one post. */
  post: string;
  /** Boosted spend in fils (a whole number, so it saves as JSON). */
  spendFils: number | null;
  /** The campaign a post or day belongs to ("" when none). */
  campaign?: string;
  /** The engagements split by kind (whole; absent when not given). */
  likes?: number;
  comments?: number;
  shares?: number;
  saves?: number;
  clicks?: number;
  /** The hour of day (0 to 23) a post went out, when it is a post. */
  hour?: number;
}

export type AccountType = "company" | "personal";

interface Base {
  /** For the demo source only: the last day it has delivered (ISO). A
   * scheduled run moves it on; absent means the whole demo period. */
  through?: string;
  /** For a CSV import in skip mode: the lines left out (a rejection
   * report was offered for them). Absent means none. */
  rejected?: number;
  /** The company's own account that owns these figures. */
  owner: string;
  accountType: AccountType;
  label: string;
}

export type InsDraft =
  | (Base & { kind: "import"; data: "website"; origin: "csv" | "demo";
    rows: WebRow[] })
  | (Base & { kind: "import"; data: "social"; origin: "csv" | "demo";
    rows: SocRow[] })
  | { kind: "connect"; data: DataKind; platform: Platform | "website";
    account: string }
  | { kind: "disconnect"; data: DataKind; platform: Platform | "website" }
  | { kind: "clear"; data: DataKind }
  | { kind: "report"; data: DataKind; format: "pdf" | "csv" };

export type InsEvent = InsDraft & { seq: number; by: string; on: string };
export type InsImport = Extract<InsEvent, { kind: "import" }>;

export interface InsSlice { insLog: InsEvent[]; insNext: number }
export const INS_INITIAL: InsSlice = {
  insLog: [
    ...(["website"] as const).map((p, i): InsEvent => ({ kind: "connect",
      data: "website", platform: p, account: SEED_ACCOUNT, seq: i + 1,
      by: SEED_BY, on: SEED_ON })),
    ...(["instagram", "linkedin", "facebook", "x"] as const).map(
      (p, i): InsEvent => ({ kind: "connect", data: "social",
        platform: p, account: SEED_ACCOUNT, seq: i + 2, by: SEED_BY,
        on: SEED_ON }))],
  insNext: 6 };

/** The demo source's owner: fictional, said on every screen it feeds. */
/** The accounts connected for a kind (a Demo connection each), in the
 * order they were connected; a clear drops them all. */
export function connectedOf(log: readonly InsEvent[], data: DataKind)
  : string[] {
  let on: string[] = [];
  for (const e of log) {
    if (e.data !== data) continue;
    if (e.kind === "connect") on = [...on.filter((p) => p !== e.platform),
      e.platform];
    else if (e.kind === "disconnect") on = on.filter((p) => p !== e.platform);
    else if (e.kind === "clear") on = [];
  }
  return on;
}

/** Is there anything for a kind: an import or a connection. */
export const hasData = (log: readonly InsEvent[], data: DataKind): boolean =>
  activeOf(log, data) !== null || connectedOf(log, data).length > 0;

export const DEMO_OWNER = "demo-company-account";
export const MAX_ROWS = 5000;
export const MAX_OWNER = 60;

/** Why a step is refused: a stable code, never a sentence. */
export type Why =
  | "INS_OWNER_MISSING" | "INS_OWNER_LONG" | "INS_PERSONAL_ACCOUNT"
  | "INS_NO_ROWS" | "INS_TOO_MANY_ROWS" | "INS_NOTHING_TO_CLEAR"
  | "INS_NO_DATA" | "INS_ALREADY_CONNECTED" | "INS_NOT_CONNECTED"
  | "INS_BAD_CONNECT";

/** The import that is in force for a kind: the latest not cleared. */
export function activeOf(log: readonly InsEvent[], data: DataKind)
  : InsImport | null {
  let hit: InsImport | null = null;
  for (const e of log) {
    if (e.kind === "import" && e.data === data) hit = e;
    else if (e.kind === "clear" && e.data === data) hit = null;
  }
  return hit;
}

export function whyNot(log: readonly InsEvent[], e: InsDraft): Why | null {
  switch (e.kind) {
    case "import": {
      const owner = e.owner.trim();
      if (e.accountType === "personal") return "INS_PERSONAL_ACCOUNT";
      if (owner === "") return "INS_OWNER_MISSING";
      if (owner.length > MAX_OWNER) return "INS_OWNER_LONG";
      if (e.origin === "csv" && e.rows.length === 0) return "INS_NO_ROWS";
      if (e.rows.length > MAX_ROWS) return "INS_TOO_MANY_ROWS";
      return null;
    }
    case "connect": {
      const ok = e.data === "website" ? e.platform === "website"
        : e.platform !== "website" && e.platform !== "other" &&
          (PLATFORMS as readonly string[]).includes(e.platform);
      if (!ok || e.account.trim() === "" || e.account.length > MAX_OWNER) {
        return "INS_BAD_CONNECT";
      }
      return connectedOf(log, e.data).includes(e.platform)
        ? "INS_ALREADY_CONNECTED" : null;
    }
    case "disconnect":
      return connectedOf(log, e.data).includes(e.platform) ? null
        : "INS_NOT_CONNECTED";
    case "clear":
      return hasData(log, e.data) ? null : "INS_NOTHING_TO_CLEAR";
    case "report":
      return hasData(log, e.data) ? null : "INS_NO_DATA";
  }
}
