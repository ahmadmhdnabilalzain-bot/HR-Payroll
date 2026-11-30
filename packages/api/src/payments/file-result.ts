import type { FileResultMark } from "@payroll/contract";

/**
 * The institution's result for a file, as people give it: typed marks
 * or a pasted list. Pure: no clock, no database. Lines the person does
 * not name are paid; a returned line needs the institution's reason.
 */
export interface ResultLine {
  line: number;
  /** Fils of the file's own record. */
  fils: bigint;
  state: "paid" | "returned";
  reason: string;
}

const PAID = /^(paid|accepted|ok|settled)$/i;
const BACK = /^(rejected|returned|failed|refused)$/i;
export const MIN_REASON = 2;
export const MAX_REASON = 200;

/**
 * One row each, `12, returned, account closed`. A row the file does not
 * have, a word that is neither paid nor returned, a line named twice:
 * reported by its row number (never its text) and left out; nothing is
 * guessed.
 */
export function parseResultList(text: string, known: ReadonlySet<number>)
  : { marks: FileResultMark[]; bad: number[] } {
  const marks: FileResultMark[] = [];
  const bad: number[] = [];
  const seen = new Set<number>();
  let n = 0;
  for (const raw of text.split(/\r?\n/)) {
    n += 1;
    const row = raw.trim();
    if (row === "") continue;
    const [no, word, ...rest] = row.split(/[,;\t]\s*/);
    const line = Number(no);
    if (!/^\d{1,5}$/.test(no ?? "") || !known.has(line) ||
      seen.has(line) || word === undefined) {
      bad.push(n);
    } else if (PAID.test(word.trim())) {
      seen.add(line);
      marks.push({ line, state: "paid" });
    } else if (BACK.test(word.trim())) {
      seen.add(line);
      marks.push({ line, state: "returned",
        reason: rest.join(", ").trim().slice(0, MAX_REASON) });
    } else bad.push(n);
  }
  return { marks, bad };
}

/** Typed marks checked the same way: the lines named by place. */
export function checkMarks(marks: readonly FileResultMark[],
  known: ReadonlySet<number>): { marks: FileResultMark[]; bad: number[] } {
  const bad: number[] = [];
  const seen = new Set<number>();
  marks.forEach((m, i) => {
    if (!known.has(m.line) || seen.has(m.line)) bad.push(i + 1);
    seen.add(m.line);
  });
  return { marks: [...marks], bad };
}

/**
 * Every line of the file with its state: paid unless marked. Returns
 * the lines that are returned with no reason as `needReason` (by line
 * number) so the caller can refuse; a reason is the institution's own
 * words, never guessed.
 */
export function resolveLines(file: readonly { line: number; fils: bigint }[],
  marks: readonly FileResultMark[]): { lines: ResultLine[];
  needReason: number[] } {
  const by = new Map(marks.map((m) => [m.line, m]));
  const needReason: number[] = [];
  const lines = file.map((f): ResultLine => {
    const m = by.get(f.line);
    if (m === undefined || m.state === "paid") {
      return { line: f.line, fils: f.fils, state: "paid", reason: "" };
    }
    const reason = (m.reason ?? "").trim();
    if (reason.length < MIN_REASON) needReason.push(f.line);
    return { line: f.line, fils: f.fils, state: "returned", reason };
  });
  return { lines, needReason };
}

export interface Tally {
  paidCount: number;
  returnedCount: number;
  paid: bigint;
  returned: bigint;
}

export function tally(lines: readonly ResultLine[]): Tally {
  const t: Tally = { paidCount: 0, returnedCount: 0, paid: 0n, returned: 0n };
  for (const l of lines) {
    if (l.state === "paid") {
      t.paidCount += 1;
      t.paid += l.fils;
    } else {
      t.returnedCount += 1;
      t.returned += l.fils;
    }
  }
  return t;
}
