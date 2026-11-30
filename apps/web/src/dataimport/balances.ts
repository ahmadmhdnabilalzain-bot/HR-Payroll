import { countRows, type Counts, type FileProblem, type Reason,
  type RowStatus } from "./diff";
import { cleanText, isIdText, keyOf, looksLikeFormula, parseDays,
  parseFils } from "./norm";
import type { KnownIndex } from "./people";
import { cellOf, type FieldWords, type Mapping, type Table }
  from "./table";

/**
 * Opening balances from a previous payroll: per person year-to-date
 * gross, year-to-date deductions, leave balance days and gratuity
 * accrued. Money is whole fils (integers), leave is hundredths of a
 * day. Pure; the dry run writes nothing.
 */
export type BalanceField = "ytdGross" | "ytdDeductions" | "leaveDays" |
  "gratuity";
export const BALANCE_FIELDS: readonly BalanceField[] = ["ytdGross",
  "ytdDeductions", "leaveDays", "gratuity"];

export const BALANCE_COLUMNS: readonly (FieldWords & { id: string })[] = [
  { id: "personId", words: ["id", "staffid", "staffno", "staffnumber",
    "employeeid", "employeeno", "empid", "number", "الرقمالوظيفي"] },
  { id: "ytdGross", words: ["ytdgross", "grossytd", "yeartodategross",
    "gross", "إجماليالسنة"] },
  { id: "ytdDeductions", words: ["ytddeductions", "deductionsytd",
    "yeartodatedeductions", "deductions", "الاستقطاعات"] },
  { id: "leaveDays", words: ["leavebalance", "leavedays", "leave",
    "leavebalancedays", "رصيدالإجازة"] },
  { id: "gratuity", words: ["gratuity", "gratuityaccrued", "eosb",
    "gratuityaccrual", "مكافأةنهايةالخدمة"] },
];

export interface BalanceValues {
  /** Fils. */
  ytdGross: number;
  /** Fils. */
  ytdDeductions: number;
  /** Hundredths of a day. */
  leaveDays: number;
  /** Fils. */
  gratuity: number;
}

export type BalanceHeld = ReadonlyMap<string, BalanceValues>;

export interface BalanceRow {
  row: number;
  status: RowStatus;
  id: string;
  key: string | null;
  reasons: Reason[];
  changed: BalanceField[];
  values: BalanceValues | null;
}

export interface BalanceResult {
  problems: FileProblem[];
  rows: BalanceRow[];
  counts: Counts;
}

export interface BalanceTotals {
  ytdGross: number;
  ytdDeductions: number;
  leaveDays: number;
  gratuity: number;
}

const ZERO: BalanceTotals = { ytdGross: 0, ytdDeductions: 0, leaveDays: 0,
  gratuity: 0 };

/** Totals over the rows of one status (or all but rejected). */
export function totalsOf(rows: readonly BalanceRow[],
  status?: RowStatus): BalanceTotals {
  const t = { ...ZERO };
  for (const r of rows) {
    if (r.values === null || r.status === "rejected") continue;
    if (status !== undefined && r.status !== status) continue;
    for (const f of BALANCE_FIELDS) t[f] += r.values[f];
  }
  return t;
}

export function dryRunBalances(i: { table: Table; mapping: Mapping;
  known: KnownIndex; held: BalanceHeld }): BalanceResult {
  const problems: FileProblem[] = [];
  if (i.table.problem !== null) problems.push({ code: i.table.problem });
  for (const f of ["personId", ...BALANCE_FIELDS]) {
    if ((i.mapping[f] ?? null) === null) {
      problems.push({ code: "missing-column", field: f });
    }
  }
  if (problems.length > 0) {
    return { problems, rows: [], counts: countRows([]) };
  }
  const seen = new Set<string>();
  const rows: BalanceRow[] = i.table.rows.map((r) => {
    const reasons: Reason[] = [];
    const bad = (code: Reason["code"], field?: string): void => {
      reasons.push(field === undefined ? { code } : { code, field });
    };
    const id = cleanText(cellOf(r.cells, i.mapping, "personId"));
    let key: string | null = null;
    if (id === "") bad("missing-id", "personId");
    else if (looksLikeFormula(id) || !isIdText(id)) bad("bad-id", "personId");
    else {
      const who = i.known.get(keyOf(id));
      if (who === undefined) bad("unknown-person", "personId");
      else {
        key = who.key;
        if (seen.has(key)) bad("duplicate-in-file", "personId");
        seen.add(key);
      }
    }
    const read = (f: BalanceField): number | null => {
      const raw = cleanText(cellOf(r.cells, i.mapping, f));
      if (raw === "") { bad("missing-value", f); return null; }
      const n = f === "leaveDays" ? parseDays(raw) : parseFils(raw);
      if (n === null) bad(f === "leaveDays" ? "bad-days" : "bad-amount", f);
      return n;
    };
    const g = read("ytdGross");
    const d = read("ytdDeductions");
    const l = read("leaveDays");
    const a = read("gratuity");
    if (g !== null && d !== null && d > g) {
      bad("deductions-over-gross", "ytdDeductions");
    }
    const row: BalanceRow = { row: r.row, status: "rejected", id, key,
      reasons, changed: [], values: null };
    if (reasons.length > 0 || g === null || d === null || l === null ||
      a === null || key === null) return row;
    const values: BalanceValues = { ytdGross: g, ytdDeductions: d,
      leaveDays: l, gratuity: a };
    const was = i.held.get(key);
    if (was === undefined) return { ...row, values, status: "new",
      changed: [...BALANCE_FIELDS] };
    const changed = BALANCE_FIELDS.filter((f) => was[f] !== values[f]);
    return { ...row, values, changed,
      status: changed.length === 0 ? "unchanged" : "changed" };
  });
  return { problems, rows, counts: countRows(rows) };
}
