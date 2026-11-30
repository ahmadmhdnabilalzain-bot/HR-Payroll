import { isValidIsoDate } from "../dates";
import { readTable } from "./csv";

/**
 * Past salary revisions, imported from a file (LEDGER 24da row 37).
 * History only: each row says that from a date a person's monthly
 * basic was an amount. A revision that has not happened yet goes
 * through Pay > Revisions and its sign-off, never through an import;
 * pay from before the person joined is recorded under "Pay before
 * joining" (catalogue 4.11), so a row dated before joining is refused
 * and pointed there. Nothing here changes the current pay: the
 * history is a record beside it.
 */
export const REVISION_COLUMNS = ["employee_id", "effective_date",
  "basic_monthly"] as const;
export const REVISION_OPTIONAL = ["reason"] as const;
export const REVISION_MAX_ROWS = 1000;

export interface RevisionFacts {
  joiningDate: string;
  /** Today's basic on the record, in fils, to compare the last row. */
  currentBasic: number;
  /** Dates already stored for the person (an earlier import). */
  stored: readonly string[];
}

export type RevisionProblem =
  | "missing-column" | "no-rows" | "too-many-rows" | "bad-file"
  | "need-employee" | "unknown-employee" | "bad-date" | "before-joining"
  | "in-future" | "bad-amount" | "duplicate" | "already-stored";

export interface RevisionRowProblem {
  line: number;
  column: string | null;
  code: RevisionProblem;
  value: string;
}

export interface ImportedRevision {
  line: number;
  employeeId: string;
  effective: string;
  /** Monthly basic from that date, whole fils. */
  basic: number;
  /** The basic before it, from the row before in the history; null
   * for the person's first row. */
  before: number | null;
  reason: string;
}

/** A warning does not stop the import; the screen shows it. */
export interface RevisionWarning {
  employeeId: string;
  code: "last-differs";
  /** The latest imported basic and the basic on record. */
  last: number;
  current: number;
}

export interface RevisionImport {
  rows: ImportedRevision[];
  problems: RevisionRowProblem[];
  warnings: RevisionWarning[];
  read: number;
}

const AMOUNT = /^(\d{1,9})(?:\.(\d{1,2}))?$/;
const MAX_REASON = 120;

/** "12500.5" as 1250050 fils; null when it is not such an amount. */
export function filsOfText(text: string): number | null {
  const m = AMOUNT.exec(text);
  if (m === null) return null;
  return Number(m[1]) * 100 + Number((m[2] ?? "0").padEnd(2, "0"));
}

type Facts = (id: string) => RevisionFacts | null;
type Cells = Record<string, string>;

function checkRow(line: number, c: Cells, facts: Facts, asOf: string,
  seen: Set<string>): RevisionRowProblem[] {
  const out: RevisionRowProblem[] = [];
  const bad = (column: string, code: RevisionProblem): void => {
    out.push({ line, column, code, value: c[column] ?? "" });
  };
  const id = c["employee_id"] ?? "";
  const f = id === "" ? null : facts(id);
  if (id === "") bad("employee_id", "need-employee");
  else if (f === null) bad("employee_id", "unknown-employee");
  const day = c["effective_date"] ?? "";
  if (!isValidIsoDate(day)) bad("effective_date", "bad-date");
  else if (day > asOf) bad("effective_date", "in-future");
  else if (f !== null && day < f.joiningDate) {
    bad("effective_date", "before-joining");
  } else if (f !== null && f.stored.includes(day)) {
    bad("effective_date", "already-stored");
  } else if (seen.has(`${id}|${day}`)) bad("effective_date", "duplicate");
  const basic = filsOfText(c["basic_monthly"] ?? "");
  if (basic === null || basic <= 0) bad("basic_monthly", "bad-amount");
  return out;
}

/** Each person's rows by date, with the basic before each one. */
function chain(rows: Omit<ImportedRevision, "before">[])
  : ImportedRevision[] {
  const sorted = [...rows].sort((a, b) =>
    a.employeeId.localeCompare(b.employeeId) ||
    a.effective.localeCompare(b.effective));
  return sorted.map((r, i) => {
    const prev = sorted[i - 1];
    return { ...r, before: prev !== undefined &&
      prev.employeeId === r.employeeId ? prev.basic : null };
  });
}

function warningsOf(rows: ImportedRevision[], facts: Facts)
  : RevisionWarning[] {
  const last = new Map<string, ImportedRevision>();
  for (const r of rows) last.set(r.employeeId, r);
  const out: RevisionWarning[] = [];
  for (const [id, r] of last) {
    const cur = facts(id)?.currentBasic;
    if (cur !== undefined && cur !== r.basic) {
      out.push({ employeeId: id, code: "last-differs", last: r.basic,
        current: cur });
    }
  }
  return out;
}

/** Read and check a whole file. `asOf` is the demo's today. */
export function importRevisions(text: string, facts: Facts, asOf: string)
  : RevisionImport {
  const none = (code: RevisionProblem, value: string, read = 0)
    : RevisionImport => ({ rows: [], warnings: [], read,
    problems: [{ line: 0, column: null, code, value }] });
  let table;
  try {
    table = readTable(text, REVISION_COLUMNS, REVISION_OPTIONAL);
  } catch {
    return none("bad-file", "");
  }
  if (table.missing.length > 0) {
    return { rows: [], warnings: [], read: table.rows.length,
      problems: table.missing.map((m) => ({ line: 0, column: null,
        code: "missing-column", value: m })) };
  }
  if (table.rows.length === 0) return none("no-rows", "");
  if (table.rows.length > REVISION_MAX_ROWS) {
    return none("too-many-rows", String(REVISION_MAX_ROWS),
      table.rows.length);
  }
  const good: Omit<ImportedRevision, "before">[] = [];
  const problems: RevisionRowProblem[] = [];
  const seen = new Set<string>();
  for (const { line, cells } of table.rows) {
    const found = checkRow(line, cells, facts, asOf, seen);
    seen.add(`${cells["employee_id"]}|${cells["effective_date"]}`);
    if (found.length > 0) { problems.push(...found); continue; }
    good.push({ line, employeeId: cells["employee_id"]!,
      effective: cells["effective_date"]!,
      basic: filsOfText(cells["basic_monthly"]!)!,
      reason: (cells["reason"] ?? "").slice(0, MAX_REASON) });
  }
  const rows = chain(good);
  return { rows, problems, warnings: warningsOf(rows, facts),
    read: table.rows.length };
}
