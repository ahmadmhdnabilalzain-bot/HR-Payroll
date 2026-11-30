import { addDays, parseIsoDate } from "../dates";
import { EngineError } from "../errors";
import { fils, mulDiv, type Fils } from "../money";
import { TraceBuilder } from "../trace";
import type { Traced } from "../trace-types";
import { labourPack, numOf, textOf } from "./common";

export interface WpsPaidTest {
  thresholdPercent: number;
  /** Paid over due, in percent, floored to two decimals. */
  paidPercent: string;
  /** Establishment level, Art 2(1); null before the resolution. */
  meetsThreshold: boolean | null;
  /** The least amount that reaches the threshold. */
  minimumPaid: Fils;
  shortfallToThreshold: Fils;
  wording: string;
}

const WORDING = "As we read it, Resolution 340/2026 Art 2(1): an " +
  "establishment is deemed to have met its wage payment duty where, " +
  "no later than the due date, it transfers no less than 85% of the " +
  "total wages due. For one worker, " +
  "85% counts only when the difference is from lawful deductions " +
  "(Art 2(2)), and the worker's right to claim any amount due remains.";

function fixed2(hundredths: bigint): string {
  const frac = String(hundredths % 100n).padStart(2, "0");
  return `${hundredths / 100n}.${frac}`;
}

/**
 * The 85% paid test of Resolution 340/2026 Art 2, from the total wages
 * due and the amount transferred by the due date. `dueDate`, when
 * given, is checked against the resolution's start (1 June 2026).
 */
export function wpsPaidTest(
  wagesDue: Fils,
  wagesPaid: Fils,
  dueDate?: string,
): Traced<WpsPaidTest> {
  if (wagesDue <= 0n || wagesPaid < 0n) {
    throw new EngineError("INVALID_AMOUNT",
      "wages due must be above 0 and wages paid not negative",
      { wagesDue: String(wagesDue), wagesPaid: String(wagesPaid) });
  }
  const pack = labourPack(dueDate ?? "2026-06-01");
  const pct = numOf(pack, "wpsPaidThresholdPercent");
  const from = textOf(pack, "wpsRes340InForceFrom");
  const inForce = dueDate === undefined || dueDate >= from.v;
  const need = mulDiv(wagesDue, BigInt(pct.v), 100n, "UP");
  const ok = wagesPaid >= need;
  const short = ok ? 0n : need - wagesPaid;
  const paidPct = fixed2((wagesPaid * 10000n) / wagesDue);
  const t = new TraceBuilder();
  t.add({ id: "labour.wps.paid-test", label: "WPS 85% paid test",
    formula: "wages paid >= 85% of wages due (rounded up to the fils)",
    inputs: { wagesDue: String(wagesDue), wagesPaid: String(wagesPaid),
      dueDate: dueDate ?? "not given" },
    result: inForce ? String(ok) : "not in force", rules: [pct.rule,
      from.rule] });
  return { value: { thresholdPercent: pct.v, paidPercent: paidPct,
    meetsThreshold: inForce ? ok : null, minimumPaid: need,
    shortfallToThreshold: fils(inForce ? short : 0n), wording: WORDING },
  trace: t.lines() };
}

export interface WpsStep {
  /** Days after the due date, as Annex 1 lists them. */
  dayAfterDue: number;
  date: string;
  step: string;
}

/** What Annex 1 lists for each day; no amount is stated in it. */
const STEPS: Record<number, string> = {
  1: "monitoring",
  2: "notices to the establishment",
  5: "new work permits suspended",
  11: "administrative fine under Cabinet Resolution 21/2020 (amount not " +
    "in the resolution); reclassification to the Third Category in the " +
    "event of a repeated violation within six months",
  16: "automatic labour dispute, for establishments with 25 or more " +
    "workers",
  21: "executive instrument (fewer than 50 workers) or collective " +
    "dispute (50 or more); attachment and travel ban; Public " +
    "Prosecution referral for 50 or more on a repeat within two months",
};

/**
 * The Annex 1 steps by day after the due date, as we read it: each
 * date is the due date plus the day number. No amount is computed.
 */
export function wpsAnnexSteps(dueDate: string): Traced<WpsStep[]> {
  parseIsoDate(dueDate, "dueDate");
  const pack = labourPack(dueDate);
  const days = textOf(pack, "wpsAnnexDays");
  const list = days.v.split(",").map((d) => Number(d));
  const steps = list.map((n) => {
    const step = STEPS[n];
    if (step === undefined) {
      throw new EngineError("UNKNOWN_WPS_STEP",
        "no wording for the Annex day", { day: String(n) });
    }
    return { dayAfterDue: n, date: addDays(dueDate, n), step };
  });
  const t = new TraceBuilder();
  t.add({ id: "labour.wps.steps", label: "WPS Annex 1 steps",
    formula: "due date + day number, for each Annex day",
    inputs: { dueDate }, result: days.v, rules: [days.rule] });
  return { value: steps, trace: t.lines() };
}
