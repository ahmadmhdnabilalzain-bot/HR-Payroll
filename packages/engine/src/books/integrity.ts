/**
 * FIN-008 ledger integrity check (LEDGER 24dm). Pure: plain journals in,
 * findings out. It checks the books against themselves (balance, series,
 * accounts, reversals, period locks); it proves nothing to an authority.
 * Money is bigint fils. No clock: `today` is always passed in.
 */

export type IntegrityCode =
  | "JOURNAL_UNBALANCED" | "SERIES_GAP" | "SERIES_DUPLICATE"
  | "ORPHAN_LINE" | "ORPHAN_REVERSAL" | "PERIOD_LOCK_BREACH"
  | "TRIAL_OUT" | "EMPTY_JOURNAL";

/** The checks in the order a report lists them. */
export const INTEGRITY_CODES: readonly IntegrityCode[] = [
  "JOURNAL_UNBALANCED", "SERIES_GAP", "SERIES_DUPLICATE", "ORPHAN_LINE",
  "ORPHAN_REVERSAL", "PERIOD_LOCK_BREACH", "TRIAL_OUT", "EMPTY_JOURNAL"];

export type IntegritySeverity = "error" | "warning";

export interface IntegrityLine {
  account: string;
  debit: bigint;
  credit: bigint;
}

export interface IntegrityJournal {
  id: string;
  series: string;
  /** The journal's number in its series: 1, 2, 3 (gapless). */
  number: number;
  /** The month it belongs to, "YYYY-MM". */
  period: string;
  /** ISO date the journal is dated. */
  postingDate: string;
  /** ISO date it was entered. */
  entryDate: string;
  origin: string;
  source: string;
  reverses: string | null;
  reversedBy: string | null;
  lines: readonly IntegrityLine[];
}

export interface IntegrityPeriod {
  period: string;
  status: "open" | "soft-closed" | "closed";
  /** ISO date the month was closed; null when not known (not checked). */
  closedOn: string | null;
}

export interface IntegrityInput {
  journals: readonly IntegrityJournal[];
  /** Every account code on the chart. */
  accounts: readonly string[];
  periods: readonly IntegrityPeriod[];
}

export interface IntegrityFinding {
  code: IntegrityCode;
  severity: IntegritySeverity;
  /** The journals concerned, in input order; empty for TRIAL_OUT. */
  journalIds: readonly string[];
  /** A stable, language-free pointer: a series, an account, a number. */
  ref: string;
  /** Debits less credits where that is the finding; else null. */
  difference: bigint | null;
}

export interface IntegrityCheck {
  code: IntegrityCode;
  findings: number;
  pass: boolean;
}

export interface IntegrityReport {
  /** True when there is no finding of severity error. */
  ok: boolean;
  /** Journals looked at. */
  checked: number;
  /** The first journal id named by any finding, or null. */
  firstBad: string | null;
  findings: IntegrityFinding[];
  checks: IntegrityCheck[];
  totals: { debit: bigint; credit: bigint };
}

const sums = (j: IntegrityJournal): { d: bigint; c: bigint } => {
  let d = 0n;
  let c = 0n;
  for (const l of j.lines) {
    d += l.debit;
    c += l.credit;
  }
  return { d, c };
};

const find = (code: IntegrityCode, journalIds: string[], ref: string,
  difference: bigint | null = null,
  severity: IntegritySeverity = code === "EMPTY_JOURNAL" ? "warning"
    : "error"): IntegrityFinding =>
  ({ code, severity, journalIds, ref, difference });

function series(js: readonly IntegrityJournal[]): IntegrityFinding[] {
  const by = new Map<string, IntegrityJournal[]>();
  for (const j of js) by.set(j.series, [...(by.get(j.series) ?? []), j]);
  const out: IntegrityFinding[] = [];
  for (const [name, list] of by) {
    const count = new Map<number, IntegrityJournal[]>();
    for (const j of list) {
      count.set(j.number, [...(count.get(j.number) ?? []), j]);
    }
    for (const [n, same] of count) {
      if (same.length > 1) {
        out.push(find("SERIES_DUPLICATE", same.map((j) => j.id),
          `${name}-${n}`));
      }
    }
    const bad = list.filter((j) => !Number.isInteger(j.number) ||
      j.number < 1);
    if (bad.length > 0) {
      out.push(find("SERIES_GAP", bad.map((j) => j.id), `${name}-invalid`));
    }
    const nums = [...count.keys()].filter((n) => Number.isInteger(n) &&
      n >= 1).sort((a, b) => a - b);
    const max = nums[nums.length - 1] ?? 0;
    const have = new Set(nums);
    const missing: number[] = [];
    for (let n = 1; n <= max; n += 1) if (!have.has(n)) missing.push(n);
    if (missing.length > 0) {
      const after = new Set<string>();
      for (const m of missing) {
        const next = nums.find((n) => n > m);
        for (const j of count.get(next ?? -1) ?? []) after.add(j.id);
      }
      out.push(find("SERIES_GAP", [...after],
        `${name}:${missing.join(",")}`));
    }
  }
  return out;
}

/** Runs every check over the journals as given. Order is stable. */
export function checkBooksIntegrity(input: IntegrityInput)
  : IntegrityReport {
  const { journals: js } = input;
  const codes = new Set(input.accounts);
  const byId = new Map(js.map((j) => [j.id, j]));
  const per = new Map(input.periods.map((p) => [p.period, p]));
  const all: IntegrityFinding[] = [];
  let debit = 0n;
  let credit = 0n;
  for (const j of js) {
    const { d, c } = sums(j);
    debit += d;
    credit += c;
    if (j.lines.length === 0) {
      all.push(find("EMPTY_JOURNAL", [j.id], j.series));
    } else if (d !== c) {
      all.push(find("JOURNAL_UNBALANCED", [j.id], j.series, d - c));
    }
    const strays = [...new Set(j.lines.map((l) => l.account)
      .filter((a) => !codes.has(a)))];
    for (const a of strays) all.push(find("ORPHAN_LINE", [j.id], a));
    const gone = j.reverses !== null && (byId.get(j.reverses) === undefined
      || byId.get(j.reverses)?.reversedBy !== j.id);
    const goneBy = j.reversedBy !== null &&
      (byId.get(j.reversedBy) === undefined ||
        byId.get(j.reversedBy)?.reverses !== j.id);
    if (gone || goneBy) {
      all.push(find("ORPHAN_REVERSAL", [j.id], j.reverses ?? j.reversedBy
        ?? ""));
    }
    const p = per.get(j.postingDate.slice(0, 7));
    if (p !== undefined && p.status === "closed" && p.closedOn !== null &&
      j.entryDate > p.closedOn) {
      all.push(find("PERIOD_LOCK_BREACH", [j.id], p.period));
    }
  }
  all.push(...series(js));
  if (debit !== credit) {
    all.push(find("TRIAL_OUT", [], "trial", debit - credit));
  }
  const order = (f: IntegrityFinding): number =>
    INTEGRITY_CODES.indexOf(f.code);
  const findings = all.map((f, i) => ({ f, i }))
    .sort((a, b) => order(a.f) - order(b.f) || a.i - b.i).map((x) => x.f);
  const checks = INTEGRITY_CODES.map((code) => {
    const n = findings.filter((f) => f.code === code).length;
    return { code, findings: n, pass: n === 0 };
  });
  return { ok: !findings.some((f) => f.severity === "error"),
    checked: js.length, firstBad: findings.find((f) =>
      f.journalIds.length > 0)?.journalIds[0] ?? null,
    findings, checks, totals: { debit, credit } };
}

// ---- The schedule rule ------------------------------------------------

export type IntegrityFrequency = "off" | "daily" | "weekly" | "monthly";

export interface IntegrityScheduleResult {
  /** A run is due on `today`. */
  due: boolean;
  /** The next date a run falls due; null while the schedule is off. */
  nextDue: string | null;
}

/** Days since 1970-01-01 for a civil date (no clock, no Date). */
function toDays(y: number, m: number, d: number): number {
  const yy = m <= 2 ? y - 1 : y;
  const era = Math.floor(yy / 400);
  const yoe = yy - era * 400;
  const doy = Math.floor((153 * (m + (m > 2 ? -3 : 9)) + 2) / 5) + d - 1;
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
  return era * 146097 + doe - 719468;
}

function fromDays(z0: number): [number, number, number] {
  const z = z0 + 719468;
  const era = Math.floor(z / 146097);
  const doe = z - era * 146097;
  const yoe = Math.floor((doe - Math.floor(doe / 1460) +
    Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365);
  const doy = doe - (365 * yoe + Math.floor(yoe / 4) -
    Math.floor(yoe / 100));
  const mp = Math.floor((5 * doy + 2) / 153);
  const d = doy - Math.floor((153 * mp + 2) / 5) + 1;
  const m = mp < 10 ? mp + 3 : mp - 9;
  return [yoe + era * 400 + (m <= 2 ? 1 : 0), m, d];
}

const parts = (iso: string): [number, number, number] => {
  const [y, m, d] = iso.split("-").map(Number);
  return [y ?? 1970, m ?? 1, d ?? 1];
};

const iso = (y: number, m: number, d: number): string =>
  `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-` +
  String(d).padStart(2, "0");

const monthDays = (y: number, m: number): number =>
  toDays(m === 12 ? y + 1 : y, m === 12 ? 1 : m + 1, 1) - toDays(y, m, 1);

/** The day after `last` that a run falls due on, for a frequency. */
export function integrityNextAfter(freq: Exclude<IntegrityFrequency,
  "off">, last: string): string {
  const [y, m, d] = parts(last);
  if (freq === "monthly") {
    const ny = m === 12 ? y + 1 : y;
    const nm = m === 12 ? 1 : m + 1;
    return iso(ny, nm, Math.min(d, monthDays(ny, nm)));
  }
  const [ry, rm, rd] = fromDays(toDays(y, m, d) +
    (freq === "daily" ? 1 : 7));
  return iso(ry, rm, rd);
}

/**
 * Is a run due on `today`, and when is the next one due? A schedule
 * that has never run is due at once; one that is off never is.
 */
export function integritySchedule(i: { frequency: IntegrityFrequency;
  lastRun: string | null; today: string }): IntegrityScheduleResult {
  if (i.frequency === "off") return { due: false, nextDue: null };
  if (i.lastRun === null) return { due: true, nextDue: i.today };
  const next = integrityNextAfter(i.frequency, i.lastRun);
  return { due: i.today >= next, nextDue: next };
}
