import { addDays, daysBetween, formatIsoDate, parseIsoDate } from "../dates";
import { EngineError } from "../errors";
import {
  calculateGratuity,
  type GratuityOutcome,
  type WorkerClass,
} from "../gratuity";
import { mulDiv, type Fils, type RoundingMode } from "../money";
import { GRATUITY_PACKS } from "../rules/gratuity-pack";
import { requireParam, selectPack } from "../rules/select";
import type { PostingGroup, PostingTerm } from "./rules";

/**
 * Month-end provisions for end of service and leave (slice E, spec
 * 3.4). Pure: people and an as-at date go in, targets and the
 * movement against the opening balance come out. Two figures stay
 * apart: the computed entitlement at the date (the engine's own
 * `calculateGratuity`, last working day = the date) and the accounting
 * provision the tenant's method makes of it. The figure is called
 * "computed entitlement", never "the legal liability".
 */
export const ACCRUAL_METHODS = ["statutory-entitlement",
  "accrue-from-joining", "actuarial-supplied"] as const;
export type AccrualMethod = (typeof ACCRUAL_METHODS)[number];

export interface AccrualPerson {
  /** An opaque reference (the employee id); never a name. */
  ref: string;
  department: string | null;
  joiningDate: string;
  /** Null while employed; a date on or after the as-at date is later. */
  lastWorkingDate: string | null;
  basicMonthly: Fils;
  workerClass: WorkerClass;
  unpaidLeaveDays: number;
  /** Annual leave left, in halves, as the leave screens count it. */
  leaveHalves: number;
}

export interface AccrualFlag {
  ref: string;
  code: string;
  reason: string;
}

export interface PersonTarget {
  ref: string;
  department: string | null;
  gratuity: bigint;
  leave: bigint;
  /** What the engine said of the gratuity (not-eligible and so on). */
  outcome: GratuityOutcome | "refused" | "left" | "not-started";
}

export interface ProvisionTargets {
  asOf: string;
  method: AccrualMethod;
  people: PersonTarget[];
  flags: AccrualFlag[];
}

/** The pack parameters a figure rests on, with their source status. */
export function accrualSourceStatuses(asOf: string)
  : { key: string; status: string; note: string }[] {
  const pack = selectPack(GRATUITY_PACKS, asOf);
  const keys: [string, string][] = [
    ["dailyWageDivisor", "Day rate of the gratuity"],
    ["partYearProRata", "Part of a year"],
    ["leavePayDivisor", "Day rate of unused leave"],
    ["yearDayCount", "Days in a year"],
    ["endDateInclusive", "Last day counted"]];
  return keys.map(([key, note]) => ({ key, note,
    status: requireParam(pack, key).status }));
}

/** Joining date plus whole years (29 February joiners: 28 February). */
export function anniversaryOf(joining: string, years: number): string {
  const j = parseIsoDate(joining);
  const y = j.y + years;
  const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  const d = j.m === 2 && j.d === 29 && !leap ? 28 : j.d;
  return formatIsoDate({ y, m: j.m, d });
}

interface Gratuity {
  outcome: GratuityOutcome | "refused";
  amount: bigint;
  reason: string;
}

function gratuityOn(p: AccrualPerson, date: string): Gratuity {
  try {
    const g = calculateGratuity({ joiningDate: p.joiningDate,
      lastWorkingDate: date, unpaidLeaveDays: p.unpaidLeaveDays,
      lastBasicMonthly: p.basicMonthly, workerClass: p.workerClass },
    GRATUITY_PACKS).value;
    return { outcome: g.outcome,
      amount: g.outcome === "paid" ? g.amount : 0n, reason: g.reason };
  } catch (e) {
    if (!(e instanceof EngineError)) throw e;
    return { outcome: "refused", amount: 0n, reason: e.code };
  }
}

/** The engine's own leave rate: basic / divisor per day, one rounding. */
export function leaveValue(basic: Fils, halves: number, asOf: string)
  : bigint {
  if (halves <= 0) return 0n;
  const pack = selectPack(GRATUITY_PACKS, asOf);
  const divisor = BigInt(Number(requireParam(pack, "leavePayDivisor").value));
  const mode = requireParam(pack, "roundingMode").value as RoundingMode;
  return mulDiv(basic, BigInt(halves), 2n * divisor, mode);
}

/** Straight line towards the first anniversary's entitlement. */
function fromJoining(p: AccrualPerson, asOf: string): bigint | null {
  const first = anniversaryOf(p.joiningDate, 1);
  const target = gratuityOn(p, first);
  if (target.outcome !== "paid") return null;
  const done = BigInt(daysBetween(p.joiningDate, asOf) + 1);
  const span = BigInt(daysBetween(p.joiningDate, first) + 1);
  return mulDiv(target.amount as Fils, done, span, "HALF_UP");
}

function targetOf(p: AccrualPerson, asOf: string, method: AccrualMethod,
  flags: AccrualFlag[]): PersonTarget {
  const base = { ref: p.ref, department: p.department };
  if (p.joiningDate > asOf) {
    return { ...base, gratuity: 0n, leave: 0n, outcome: "not-started" };
  }
  if (p.lastWorkingDate !== null && p.lastWorkingDate < asOf) {
    return { ...base, gratuity: 0n, leave: 0n, outcome: "left" };
  }
  const g = gratuityOn(p, asOf);
  const leave = leaveValue(p.basicMonthly, p.leaveHalves, asOf);
  let gratuity = g.amount;
  if (g.outcome === "refused" || g.outcome === "not-applicable") {
    // A UAE or GCC national has no labour-law gratuity: the person is
    // named with the reason and the month goes on (spec 3.4).
    flags.push({ ref: p.ref, code: g.outcome === "refused"
      ? g.reason : "GRATUITY_NOT_APPLICABLE", reason: g.reason });
  } else if (g.outcome === "not-eligible" &&
    method === "accrue-from-joining") {
    gratuity = fromJoining(p, asOf) ?? 0n;
  }
  return { ...base, gratuity, leave, outcome: g.outcome };
}

/** Each person's target at the date, under the tenant's method. */
export function provisionTargets(people: readonly AccrualPerson[],
  asOf: string, method: AccrualMethod): ProvisionTargets {
  parseIsoDate(asOf);
  const flags: AccrualFlag[] = [];
  const sorted = [...people].sort((a, b) => a.ref < b.ref ? -1
    : a.ref > b.ref ? 1 : 0);
  return { asOf, method, flags,
    people: sorted.map((p) => targetOf(p, asOf, method, flags)) };
}

export interface Balance {
  gratuity: bigint;
  leave: bigint;
}

export interface ProvisionRoll {
  /** Closing per person (kept sealed; the journal has totals only). */
  closing: Map<string, Balance>;
  groups: PostingGroup[];
  opening: Balance;
  closingTotal: Balance;
  up: Balance;
  down: Balance;
}

const pos = (n: bigint): bigint => (n > 0n ? n : 0n);

/**
 * The movement from the opening balance to the targets: by department,
 * what goes up (a charge) and what comes down (a credit back), each as
 * its own non-negative term. A person with an opening balance and no
 * target any more (left, removed) comes down to zero in their own
 * department group, so the books never keep a ghost.
 */
export function rollProvision(targets: ProvisionTargets,
  opening: ReadonlyMap<string, Balance>,
  departmentOf: ReadonlyMap<string, string | null> = new Map())
  : ProvisionRoll {
  const closing = new Map<string, Balance>();
  const by = new Map<string | null, { n: number;
    t: Partial<Record<PostingTerm, bigint>> }>();
  const sum = { up: { gratuity: 0n, leave: 0n },
    down: { gratuity: 0n, leave: 0n },
    open: { gratuity: 0n, leave: 0n }, close: { gratuity: 0n, leave: 0n } };
  const seen = new Set<string>();
  const put = (dept: string | null, term: PostingTerm, v: bigint,
    counts: boolean) => {
    const g = by.get(dept) ?? { n: 0, t: {} };
    if (counts) g.n += 1;
    if (v > 0n) g.t[term] = (g.t[term] ?? 0n) + v;
    by.set(dept, g);
  };
  const one = (ref: string, dept: string | null, tg: bigint, tl: bigint,
    counts: boolean) => {
    const o = opening.get(ref) ?? { gratuity: 0n, leave: 0n };
    seen.add(ref);
    put(dept, "accrual.gratuity-up", pos(tg - o.gratuity), counts);
    put(dept, "accrual.gratuity-down", pos(o.gratuity - tg), false);
    put(dept, "accrual.leave-up", pos(tl - o.leave), false);
    put(dept, "accrual.leave-down", pos(o.leave - tl), false);
    sum.up.gratuity += pos(tg - o.gratuity);
    sum.down.gratuity += pos(o.gratuity - tg);
    sum.up.leave += pos(tl - o.leave);
    sum.down.leave += pos(o.leave - tl);
    sum.open.gratuity += o.gratuity;
    sum.open.leave += o.leave;
    sum.close.gratuity += tg;
    sum.close.leave += tl;
    if (tg > 0n || tl > 0n) closing.set(ref, { gratuity: tg, leave: tl });
  };
  for (const p of targets.people) {
    one(p.ref, p.department, p.gratuity, p.leave, true);
  }
  const rest = [...opening.entries()].sort((a, b) =>
    a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0);
  for (const [ref, o] of rest) {
    if (seen.has(ref) || (o.gratuity === 0n && o.leave === 0n)) continue;
    one(ref, departmentOf.get(ref) ?? null, 0n, 0n, true);
  }
  const groups = [...by.entries()].map(([department, g]) => ({
    department, headcount: g.n, terms: g.t }));
  return { closing, groups, up: sum.up, down: sum.down,
    opening: sum.open, closingTotal: sum.close };
}

/**
 * The actuarial figure the auditor supplies against the computed
 * entitlement: its own movement, its own journal (spec 3.4). The
 * adjustment is the supplied total less the people's computed total.
 */
export function actuarialMovement(supplied: bigint, computed: bigint,
  openingAdjustment: bigint): { closing: bigint; up: bigint;
  down: bigint } {
  if (supplied < 0n) {
    throw new EngineError("INVALID_AMOUNT",
      "The supplied figure cannot be negative");
  }
  const closing = supplied - computed;
  return { closing, up: pos(closing - openingAdjustment),
    down: pos(openingAdjustment - closing) };
}

/** What a settlement does with the provision held for the leaver. */
export interface SettlementRelease {
  gratuityHeld: bigint;
  leaveHeld: bigint;
  gratuityShort: bigint;
  gratuityOver: bigint;
  leaveShort: bigint;
  leaveOver: bigint;
}

/**
 * The provision clears first (spec slice E: "settlement uses the
 * provision first"): the held balance is released in full; what the
 * settlement costs beyond it is expensed (short), what the provision
 * held beyond it is given back (over). Held plus short less over is
 * always the settled amount, so the journal balances to the settlement.
 */
export function settleAgainstProvision(gratuity: bigint, leave: bigint,
  held: Balance): SettlementRelease {
  if (gratuity < 0n || leave < 0n || held.gratuity < 0n ||
    held.leave < 0n) {
    throw new EngineError("INVALID_AMOUNT", "Amounts cannot be negative");
  }
  return { gratuityHeld: held.gratuity, leaveHeld: held.leave,
    gratuityShort: pos(gratuity - held.gratuity),
    gratuityOver: pos(held.gratuity - gratuity),
    leaveShort: pos(leave - held.leave),
    leaveOver: pos(held.leave - leave) };
}

/** The roll-forward of one balance: it must close to the ledger. */
export interface RollForward {
  opening: bigint;
  charge: bigint;
  paid: bigint;
  adjustment: bigint;
  closing: bigint;
}

export const rollForwardOf = (r: Omit<RollForward, "closing">)
  : RollForward => ({ ...r, closing: r.opening + r.charge - r.paid +
  r.adjustment });

/** The last day of a "YYYY-MM" month. */
export function periodEnd(period: string): string {
  const y = Number(period.slice(0, 4));
  const m = Number(period.slice(5, 7));
  parseIsoDate(`${period}-01`);
  const next = m === 12 ? `${y + 1}-01-01`
    : `${y}-${String(m + 1).padStart(2, "0")}-01`;
  return addDays(next, -1);
}
