import { cellText, parseCsv, rawCsv } from "../lib/csv";
import { say, wordOf } from "./words";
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
  /** Lines that are fine (the rows kept in skip mode). */
  accepted: number;
  /** Data lines with at least one problem. */
  rejected: number;
  /** The whole file is refused (a header, size, person or personal
   * account problem), whatever the mode. */
  refusedFile: boolean;
}

/** `skipRejected`: keep the good lines and list the rest as problems.
 * The default is strict: a file with any problem imports nothing. A
 * refused file (see `refusedFile`) imports nothing in either mode. */
export interface ReadOptions { skipRejected?: boolean }

/** A file over this many characters is refused before it is parsed. */
export const MAX_CHARS = 1_000_000;

export const LAYOUTS: Record<DataKind, { required: readonly string[];
  optional: readonly string[] }> = {
  website: { required: ["date", "source", "page", "visits",
    "unique_visitors"], optional: ["device", "country", "campaign",
    "conversions", "account_type"] },
  social: { required: ["date", "platform", "posts", "reach",
    "engagements"], optional: ["followers", "post", "spend_aed",
    "campaign", "likes", "comments", "shares", "saves", "clicks", "hour",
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

function reader<R>(textIn: string, kind: DataKind, opt: ReadOptions,
  dupKey: (c: Cells) => string,
  line: (c: Cells, row: number, bad: (code: string, column?: string) =>
    void) => R | null): Parsed<R> {
  const refused = (p: Problem[]): Parsed<R> => ({ rows: [], problems: p,
    total: 0, accountType: null, accepted: 0, rejected: 0,
    refusedFile: true });
  if (textIn.length > MAX_CHARS) {
    return refused([{ row: 1, code: "INS_FILE_TOO_BIG" }]);
  }
  const all = parseCsv(textIn).filter((r) => r.some((c) => c.trim() !== ""));
  const h = head(all, kind);
  if (Array.isArray(h)) return refused(h);
  const data = all.slice(1);
  const problems: Problem[] = [];
  const rows: R[] = [];
  const seen = new Set<string>();
  const badRows = new Set<number>();
  let accountType: AccountType | null = null;
  let whole = false;
  if (data.length === 0) {
    problems.push({ row: 1, code: "INS_NO_ROWS" });
    whole = true;
  }
  if (data.length > MAX_ROWS) {
    problems.push({ row: 1, code: "INS_TOO_MANY_ROWS" });
    whole = true;
  }
  data.slice(0, MAX_ROWS).forEach((cells, i) => {
    const row = i + 2;
    const c: Cells = {};
    h.cols.forEach((name, j) => { c[name] = (cells[j] ?? "").trim(); });
    if (c["account_type"] !== undefined && c["account_type"] !== "") {
      const t = c["account_type"].toLowerCase();
      if (PERSONAL_TYPE.test(t)) {
        accountType = "personal";
        whole = true;
        badRows.add(row);
        problems.push({ row, code: "INS_PERSONAL_ACCOUNT",
          column: "account_type" });
      } else accountType ??= "company";
    }
    const before = problems.length;
    const bad = (code: string, column?: string): void => {
      problems.push({ row, code, ...(column === undefined ? {}
        : { column }) });
    };
    const r = line(c, row, bad);
    if (r !== null && problems.length === before) {
      const key = dupKey(c);
      if (seen.has(key)) bad("INS_DUPLICATE_ROW");
      else seen.add(key);
    }
    if (problems.length > before) badRows.add(row);
    else if (r !== null) rows.push(r);
  });
  const kept = opt.skipRejected === true && whole ? [] : rows;
  return { rows: kept, problems, total: data.length, accountType,
    accepted: kept.length, rejected: badRows.size, refusedFile: whole };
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

const lc = (v: string | undefined): string => (v ?? "").toLowerCase();

/** Website layout: date,source,page,visits,unique_visitors[,device,
 * country,campaign,conversions]. */
export function parseWebsite(textIn: string, opt: ReadOptions = {})
  : Parsed<WebRow> {
  const dup = (c: Cells): string => ["date", "source", "page", "device",
    "country"].map((k) => lc(c[k])).join("|");
  return reader<WebRow>(textIn, "website", opt, dup, (c, _row, bad) => {
    if (!real(c["date"] ?? "")) bad("INS_BAD_DATE", "date");
    const source = (c["source"] ?? "").toLowerCase();
    if (!(TRAFFIC_SOURCES as readonly string[]).includes(source)) {
      bad("INS_BAD_SOURCE", "source");
    }
    const visits = count(c, "visits", bad);
    const unique = count(c, "unique_visitors", bad);
    if (unique > visits) bad("INS_UNIQUE_ABOVE_VISITS", "unique_visitors");
    const row: WebRow = { date: c["date"] ?? "",
      source: source as TrafficSource, page: text(c, "page", bad, 120),
      visits, unique, device: text(c, "device", bad, 20).toLowerCase(),
      country: text(c, "country", bad, 40) };
    if (c["campaign"] !== undefined) {
      row.campaign = text(c, "campaign", bad, 60);
    }
    if (c["conversions"] !== undefined) {
      row.conversions = (c["conversions"] === "") ? 0
        : count(c, "conversions", bad);
    }
    return row;
  });
}

/** The optional split of engagements (whole numbers; their sum may not
 * be above engagements). */
const SPLIT = ["likes", "comments", "shares", "saves", "clicks"] as const;

/** Social layout: date,platform,posts,reach,engagements[,followers,
 * post,spend_aed,campaign,likes,comments,shares,saves,clicks,hour]. */
export function parseSocial(textIn: string, opt: ReadOptions = {})
  : Parsed<SocRow> {
  const dup = (c: Cells): string => ["date", "platform", "post"]
    .map((k) => lc(c[k])).join("|");
  return reader<SocRow>(textIn, "social", opt, dup, (c, _row, bad) => {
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
    const row: SocRow = { date: c["date"] ?? "",
      platform: platform as Platform, followers, posts, reach,
      engagements, post: text(c, "post", bad, 120), spendFils };
    if (c["campaign"] !== undefined) {
      row.campaign = text(c, "campaign", bad, 60);
    }
    const split = SPLIT.filter((k) => (c[k] ?? "") !== "");
    if (split.length > 0) {
      let sum = 0;
      for (const k of split) {
        const n = count(c, k, bad);
        sum += n;
        row[k] = n;
      }
      if (sum > engagements) bad("INS_SPLIT_ABOVE_ENGAGEMENTS", split[0]);
    }
    if ((c["hour"] ?? "") !== "") {
      const h = whole(c["hour"] ?? "");
      if (h === null || h > 23) bad("INS_BAD_HOUR", "hour");
      else row.hour = h;
    }
    return row;
  });
}

const BOM = String.fromCharCode(0xfeff);
const LINE_CUT = 120;

/**
 * The rejection report: one CSV line per problem (row, column, code,
 * the reason in the reader's language, and the original line cut to
 * 120 characters).
 * Every cell goes through the shared writer, so a cell that starts with
 * = + - @ or a tab gets an apostrophe in front and a spreadsheet cannot
 * run it. CRLF lines, a byte order mark so Excel reads UTF-8. Pure.
 */
export function rejectionCsv(problems: readonly Problem[],
  sourceText: string, lang: "en" | "ar" = "en"): string {
  const lines: string[] = [];
  if (sourceText.length <= MAX_CHARS) {
    const recs = parseCsv(sourceText).filter((r) =>
      r.some((c) => c.trim() !== ""));
    for (const r of recs) lines.push(rawCsv([r], ""));
  }
  const reason = (p: Problem): string => {
    const k = wordOf("e.", p.code);
    return k === null ? p.code : say(lang, k, { column: p.column ?? "" });
  };
  const out: string[][] = [["row", "column", "code", "reason", "line"]];
  for (const p of problems) {
    out.push([String(p.row), p.column ?? "", p.code, reason(p),
      (lines[p.row - 1] ?? "").slice(0, LINE_CUT)]);
  }
  return BOM + out.map((r) => r.map(cellText).join(",")).join("\r\n") +
    "\r\n";
}

/** A one-week sample for each layout, for the download on the page. */
export const SAMPLE: Record<DataKind, string> = {
  website: ["date,source,page,visits,unique_visitors,device,country," +
    "campaign,conversions",
    "2026-10-19,search,/careers,120,96,mobile,AE,search-ads-careers,6",
    "2026-10-19,direct,/,80,64,desktop,AE,,0",
    "2026-10-20,social,/careers/hr-officer,45,40,mobile,AE," +
      "linkedin-hiring,3",
    "2026-10-21,email,/careers,30,26,desktop,SA,careers-newsletter,2",
    "2026-10-22,referral,/about,22,19,desktop,AE,,0"].join("\r\n") +
    "\r\n",
  social: ["date,platform,posts,reach,engagements,followers,post," +
    "spend_aed,campaign,likes,comments,shares,saves,clicks,hour",
    "2026-10-19,linkedin,1,5200,260,4100,We are hiring in Dubai,0," +
      "linkedin-hiring,150,30,40,10,30,9",
    "2026-10-20,instagram,1,3100,186,2300,Meet the finance team,150.00," +
      "culture-week,120,20,16,20,10,18",
    "2026-10-21,x,2,1800,54,980,,0,,,,,,,",
    "2026-10-22,linkedin,0,2200,66,4125,,0,,,,,,,"].join("\r\n") +
    "\r\n",
};
