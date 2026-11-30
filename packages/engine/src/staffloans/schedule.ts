import { EngineError } from "../errors";
import { mulDiv, type Fils, type RoundingMode } from "../money";
import { STAFFLOAN_PACKS } from "../rules/staffloans-pack";
import { requireParam, selectPack } from "../rules/select";
import type { ParamValue } from "../rules/types";

/**
 * Staff loan arithmetic in fils. A loan is recovered by a fixed monthly
 * instalment from its first pay month until the balance is cleared. The
 * remainder is explicit: the last instalment is whatever is left, so
 * the rows always add up to the amount and no fils is left behind.
 */
export interface PayMonth { year: number; month: number }

export interface ScheduleRow extends PayMonth {
  amount: Fils;
  balanceAfter: Fils;
}

export type Overrides = Record<string, ParamValue>;

/** The most instalments a loan may have, from the rule pack. */
export function maxInstalmentsOn(onDate: string, ov?: Overrides): number {
  const pack = selectPack(STAFFLOAN_PACKS, onDate);
  return Number(requireParam(pack, "maxInstalments", ov).value);
}

/**
 * The share of a month's wage (basis points) loan instalments may
 * take. Unsourced: throws UNSOURCED_PARAM unless the company supplies
 * `loanDeductionShareBps` in `ov`.
 */
export function loanShareBpsOn(onDate: string, ov?: Overrides): bigint {
  const pack = selectPack(STAFFLOAN_PACKS, onDate);
  const v = requireParam(pack, "loanDeductionShareBps", ov).value;
  if (typeof v !== "number" || !Number.isInteger(v) || v < 1 || v > 10000) {
    throw new EngineError("INVALID_LOAN_SHARE",
      "The loan share must be a whole number of basis points, 1 to 10000",
      { value: String(v) });
  }
  return BigInt(v);
}

function needAmount(amount: Fils, what: string): void {
  if (typeof amount !== "bigint" || amount <= 0n) {
    throw new EngineError("LOAN_AMOUNT_NOT_POSITIVE",
      `${what} must be more than zero`, { amount: String(amount) });
  }
}

function needMonth(m: PayMonth): void {
  if (!Number.isInteger(m.year) || !Number.isInteger(m.month) ||
    m.month < 1 || m.month > 12) {
    throw new EngineError("INVALID_MONTH", "A pay month is year and 1-12",
      { year: String(m.year), month: String(m.month) });
  }
}

/** "Month n after (year, month)"; n may be negative. */
export function addMonths(from: PayMonth, count: number): PayMonth {
  const index = from.year * 12 + (from.month - 1) + count;
  return { year: Math.floor(index / 12), month: ((index % 12) + 12) % 12 + 1 };
}

function needCount(n: number, max: number): void {
  if (!Number.isInteger(n) || n < 1 || n > max) {
    throw new EngineError("LOAN_INSTALMENTS_OUT_OF_RANGE",
      "Instalments must be a whole number within the limit",
      { instalments: String(n), max: String(max) });
  }
}

/**
 * The monthly instalment: the amount split evenly. Rounds up by
 * default, so the loan clears in the agreed number of instalments and
 * the last one is the smaller remainder.
 */
export function instalmentFor(amount: Fils, instalments: number, max: number,
  mode: RoundingMode = "UP"): Fils {
  needCount(instalments, max);
  needAmount(amount, "The amount");
  return mulDiv(amount, 1n, BigInt(instalments), mode);
}

/**
 * The agreed schedule: `instalments` rows at most, every row the
 * instalment except the last, which takes the explicit remainder (it
 * may be smaller or, with a rounding mode other than UP, larger). The
 * rows always add up to `amount`.
 */
export function buildSchedule(amount: Fils, instalments: number,
  from: PayMonth, max: number, mode: RoundingMode = "UP"): ScheduleRow[] {
  needMonth(from);
  const step = instalmentFor(amount, instalments, max, mode);
  const rows: ScheduleRow[] = [];
  let balance: bigint = amount;
  for (let i = 0; balance > 0n && i < instalments; i += 1) {
    const last = i === instalments - 1;
    const take = last || balance < step ? balance : step;
    balance -= take;
    rows.push({ ...addMonths(from, i), amount: take as Fils,
      balanceAfter: balance as Fils });
  }
  return rows;
}

/** The instalments still to come from `from`, until the balance clears. */
export function projectedSchedule(outstanding: Fils, instalment: Fils,
  from: PayMonth, maxRows: number): ScheduleRow[] {
  needMonth(from);
  if (outstanding <= 0n) return [];
  needAmount(instalment, "The instalment");
  const rows: ScheduleRow[] = [];
  let balance: bigint = outstanding;
  for (let i = 0; balance > 0n; i += 1) {
    if (i >= maxRows) {
      throw new EngineError("LOAN_SCHEDULE_TOO_LONG",
        "The schedule would run past the allowed number of rows",
        { maxRows: String(maxRows) });
    }
    const take = balance < instalment ? balance : instalment;
    balance -= take;
    rows.push({ ...addMonths(from, i), amount: take as Fils,
      balanceAfter: balance as Fils });
  }
  return rows;
}

/** The instalment due in a pay month: nothing before the first month. */
export function instalmentDue(loan: { outstanding: Fils; instalment: Fils;
  start: PayMonth }, at: PayMonth): Fils {
  if (at.year * 12 + at.month < loan.start.year * 12 + loan.start.month) {
    return 0n as Fils;
  }
  return (loan.outstanding < loan.instalment
    ? loan.outstanding : loan.instalment) as Fils;
}

/**
 * Shares out what may be withheld this month among the employee's
 * instalments, oldest loan first, so deductions never take net pay
 * below zero. `available` below zero counts as zero.
 */
export function capInstalments<T extends { amount: Fils }>(
  items: readonly T[], available: Fils): T[] {
  let left = available < 0n ? 0n : available;
  return items.map((item) => {
    const take = left < item.amount ? left : item.amount;
    left -= take;
    return { ...item, amount: take as Fils };
  });
}

/**
 * The most this month's loan instalments may take: `shareBps` of the
 * wage (rounded down) less what loans already took. Never negative.
 */
export function loanShareRoom(wage: Fils, shareBps: bigint,
  alreadyTaken: Fils): Fils {
  const cap = mulDiv(wage, shareBps, 10000n, "DOWN");
  const room = cap - alreadyTaken;
  return (room < 0n ? 0n : room) as Fils;
}
