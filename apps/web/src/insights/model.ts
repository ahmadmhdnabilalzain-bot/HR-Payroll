/**
 * Insights (LEDGER 24dc): website and social media figures the client
 * brings in itself (a CSV, or fictional demo data). The data model
 * enforces the company-accounts-only rule: every import names the
 * company's own account that owns the figures, and an import marked as a
 * person's private account, or holding any per-person column, is refused.
 * No scraping, no tracking code, no live call. Pure: no clock, no screen.
 */
export type DataKind = "website" | "social";

export const TRAFFIC_SOURCES =
  ["direct", "search", "social", "email", "referral", "other"] as const;
export type TrafficSource = (typeof TRAFFIC_SOURCES)[number];

export const PLATFORMS =
  ["linkedin", "instagram", "tiktok", "snapchat", "x", "other"] as const;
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
  | { kind: "clear"; data: DataKind }
  | { kind: "report"; data: DataKind; format: "pdf" | "csv" };

export type InsEvent = InsDraft & { seq: number; by: string; on: string };
export type InsImport = Extract<InsEvent, { kind: "import" }>;

export interface InsSlice { insLog: InsEvent[]; insNext: number }
export const INS_INITIAL: InsSlice = { insLog: [], insNext: 1 };

/** The demo source's owner: fictional, said on every screen it feeds. */
export const DEMO_OWNER = "demo-company-account";
export const MAX_ROWS = 5000;
export const MAX_OWNER = 60;

/** Why a step is refused: a stable code, never a sentence. */
export type Why =
  | "INS_OWNER_MISSING" | "INS_OWNER_LONG" | "INS_PERSONAL_ACCOUNT"
  | "INS_NO_ROWS" | "INS_TOO_MANY_ROWS" | "INS_NOTHING_TO_CLEAR"
  | "INS_NO_DATA";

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
    case "clear":
      return activeOf(log, e.data) === null ? "INS_NOTHING_TO_CLEAR" : null;
    case "report":
      return activeOf(log, e.data) === null ? "INS_NO_DATA" : null;
  }
}
