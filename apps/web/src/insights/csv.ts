import { parseCsv } from "../lib/csv";
import { MAX_ROWS, PLATFORMS, TRAFFIC_SOURCES, type AccountType,
  type DataKind, type Platform, type SocRow, type TrafficSource,
  type WebRow } from "./model";

/**
 * The CSV reader for the two layouts (documented on the import page).
 * It reads text only: nothing is fetched. Every problem names its row
 * (row 1 is the header) and carries a stable code; the page puts the
 * code into words. A file with any problem imports nothing.
 */
export interface Problem {
  row: number;
  code: string;
  column?: string;
}

export interface Parsed<R> {
  rows: R[];
  problems: Problem[];
  /** Data lines read (without the header). */
  total: number;
  /** What an optional account_type column said, if it was there. */
  accountType: AccountType | null;
}

export const LAYOUTS: Record<DataKind, { required: readonly string[];
  optional: readonly string[] }> = {
  website: { required: ["date", "source", "page", "visits",
    "unique_visitors"], optional: ["device", "country", "account_type"] },
  social: { required: ["date", "platform", "posts", "reach",
    "engagements"], optional: ["followers", "post", "spend_aed",
    "account_type"] },
};

/** Columns that would identify a person: the file is refused. */
const PERSON = new Set(["user", "user_id", "visitor_id", "person",
  "email", "ip", "ip_address", "cookie", "cookie_id", "device_id",
  "session_id", "username", "handle", "profile", "full_name", "phone",
  "employee", "employee_id", "name"]);
/** Header names that would identify a person (refused). */
export const PERSON_COLUMNS: readonly string[] = [...PERSON];
const PERSONAL_TYPE = /personal|private|individual|profile|person\b/;
const FORMULA = /^[=+\-@\t\r]/;

const real = (iso: string): boolean => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const t = new Date(Date.UTC(Number(iso.slice(0, 4)),
    Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10))));
  return t.toISOString().slice(0, 10) === iso;
};

const whole = (v: string): number | null =>
  /^\d{1,9}$/.test(v) ? Number(v) : null;

/** "1200.50" to fils; null when it is not an amount. */
export function filsOf(v: string): number | null {
  const m = /^(\d{1,9})(?:\.(\d{1,2}))?$/.exec(v);
  return m === null ? null
    : Number(m[1]) * 100 + Number((m[2] ?? "").padEnd(2, "0"));
}

type Cells = Record<string, string>;

/** Header check shared by both layouts; null when the file may go on. */
function head(rows: string[][], kind: DataKind): { cols: string[];
  problems: Problem[]; accountType: AccountType | null } | Problem[] {
  const header = (rows[0] ?? []).map((h) => h.trim().toLowerCase());
  if (header.length === 0 || header.every((h) => h === "")) {
    return [{ row: 1, code: "INS_EMPTY_FILE" }];
  }
  const out: Problem[] = [];
  for (const h of header) {
    if (PERSON.has(h)) {
      out.push({ row: 1, code: "INS_PERSON_COLUMN", column: h });
    }
  }
  for (const r of LAYOUTS[kind].required) {
    if (!header.includes(r)) {
      out.push({ row: 1, code: "INS_MISSING_COLUMN", column: r });
    }
  }
  for (const h of header) {
    const known = LAYOUTS[kind].required.includes(h) ||
      LAYOUTS[kind].optional.includes(h);
    if (!known && !PERSON.has(h) && h !== "") {
      out.push({ row: 1, code: "INS_UNKNOWN_COLUMN", column: h });
    }
  }
  return out.length > 0 ? out : { cols: header, problems: [],
    accountType: null };
}

function reader<R>(text: string, kind: DataKind,
  line: (c: Cells, row: number, bad: (code: string, column?: string) =>
    void) => R | null): Parsed<R> {
  const all = parseCsv(text).filter((r) => r.some((c) => c.trim() !== ""));
  const h = head(all, kind);
  if (Array.isArray(h)) {
    return { rows: [], problems: h, total: 0, accountType: null };
  }
  const data = all.slice(1);
  const problems: Problem[] = [];
  const rows: R[] = [];
  let accountType: AccountType | null = null;
  if (data.length === 0) problems.push({ row: 1, code: "INS_NO_ROWS" });
  if (data.length > MAX_ROWS) {
    problems.push({ row: 1, code: "INS_TOO_MANY_ROWS" });
  }
  data.slice(0, MAX_ROWS).forEach((cells, i) => {
    const row = i + 2;
    const c: Cells = {};
    h.cols.forEach((name, j) => { c[name] = (cells[j] ?? "").trim(); });
    if (c["account_type"] !== undefined && c["account_type"] !== "") {
      const t = c["account_type"].toLowerCase();
      if (PERSONAL_TYPE.test(t)) {
        accountType = "personal";
        problems.push({ row, code: "INS_PERSONAL_ACCOUNT",
          column: "account_type" });
      } else accountType ??= "company";
    }
    const before = problems.length;
    const r = line(c, row, (code, column) => problems.push(
      { row, code, ...(column === undefined ? {} : { column }) }));
    if (r !== null && problems.length === before) rows.push(r);
  });
  return { rows, problems, total: data.length, accountType };
}

const count = (c: Cells, k: string, bad: (code: string, col?: string) =>
  void): number => {
  const n = whole(c[k] ?? "");
  if (n === null) bad("INS_BAD_NUMBER", k);
  return n ?? 0;
};

const text = (c: Cells, k: string, bad: (code: string, col?: string) =>
  void, max: number): string => {
  const v = c[k] ?? "";
  if (FORMULA.test(v)) bad("INS_UNSAFE_TEXT", k);
  else if (v.length > max) bad("INS_TEXT_TOO_LONG", k);
  return v;
};

/** Website layout: date,source,page,visits,unique_visitors[,device,country]. */
export function parseWebsite(textIn: string): Parsed<WebRow> {
  return reader<WebRow>(textIn, "website", (c, _row, bad) => {
    if (!real(c["date"] ?? "")) bad("INS_BAD_DATE", "date");
    const source = (c["source"] ?? "").toLowerCase();
    if (!(TRAFFIC_SOURCES as readonly string[]).includes(source)) {
      bad("INS_BAD_SOURCE", "source");
    }
    const visits = count(c, "visits", bad);
    const unique = count(c, "unique_visitors", bad);
    if (unique > visits) bad("INS_UNIQUE_ABOVE_VISITS", "unique_visitors");
    return { date: c["date"] ?? "", source: source as TrafficSource,
      page: text(c, "page", bad, 120), visits, unique,
      device: text(c, "device", bad, 20).toLowerCase(),
      country: text(c, "country", bad, 40) };
  });
}

/** Social layout: date,platform,posts,reach,engagements[,followers,...]. */
export function parseSocial(textIn: string): Parsed<SocRow> {
  return reader<SocRow>(textIn, "social", (c, _row, bad) => {
    if (!real(c["date"] ?? "")) bad("INS_BAD_DATE", "date");
    const platform = (c["platform"] ?? "").toLowerCase();
    if (!(PLATFORMS as readonly string[]).includes(platform)) {
      bad("INS_BAD_PLATFORM", "platform");
    }
    const posts = count(c, "posts", bad);
    const reach = count(c, "reach", bad);
    const engagements = count(c, "engagements", bad);
    if (engagements > reach) bad("INS_ENGAGEMENT_ABOVE_REACH",
      "engagements");
    let followers: number | null = null;
    if ((c["followers"] ?? "") !== "") followers = count(c, "followers",
      bad);
    let spendFils: number | null = null;
    if ((c["spend_aed"] ?? "") !== "") {
      spendFils = filsOf(c["spend_aed"] ?? "");
      if (spendFils === null) bad("INS_BAD_NUMBER", "spend_aed");
    }
    return { date: c["date"] ?? "", platform: platform as Platform,
      followers, posts, reach, engagements,
      post: text(c, "post", bad, 120), spendFils };
  });
}

/** A one-week sample for each layout, for the download on the page. */
export const SAMPLE: Record<DataKind, string> = {
  website: ["date,source,page,visits,unique_visitors,device,country",
    "2026-11-02,search,/careers,120,96,mobile,AE",
    "2026-11-02,direct,/,80,64,desktop,AE",
    "2026-11-03,social,/careers/hr-officer,45,40,mobile,AE",
    "2026-11-04,email,/careers,30,26,desktop,SA",
    "2026-11-05,referral,/about,22,19,desktop,AE"].join("\r\n") + "\r\n",
  social: ["date,platform,posts,reach,engagements,followers,post,spend_aed",
    "2026-11-02,linkedin,1,5200,260,4100,We are hiring in Dubai,0",
    "2026-11-03,instagram,1,3100,186,2300,Meet the finance team,150.00",
    "2026-11-04,x,2,1800,54,980,,0",
    "2026-11-05,linkedin,0,2200,66,4125,,0"].join("\r\n") + "\r\n",
};
