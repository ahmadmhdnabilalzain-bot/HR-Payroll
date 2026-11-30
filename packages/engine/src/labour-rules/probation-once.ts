import { parseIsoDate } from "../dates";
import { EngineError } from "../errors";
import { boolParam, intParam } from "../gratuity-params";
import { EMPLOYMENT_PACKS } from "../rules/employment-pack";
import { selectPack } from "../rules/select";
import { TraceBuilder } from "../trace";
import type { Traced } from "../trace-types";
import { packOrNotComputed } from "./common";

/** A probation the person already had with the same employer. */
export interface PriorProbation {
  startDate: string;
  months: number;
  /** True when the worker passed it and stayed in service. */
  passed: boolean;
}

export interface ProbationOnceInput {
  priorProbations: readonly PriorProbation[];
  proposedStartDate: string;
  proposedMonths: number;
}

export type ProbationOnceFlag =
  | "second-probation-same-employer"
  | "over-maximum-months";

export interface ProbationOnceResult {
  flags: ProbationOnceFlag[];
  /** Art 9(2): a probation that was passed counts within the service. */
  priorCountsTowardService: number;
  wording: string;
  /** False when no rule pack covers the start date (before 2022-02-02):
   * no flag is raised and `reason` says why. */
  computed: boolean;
  reason: string | null;
}

const WORDING = "As we read it, DL 33 Art 9(2): a worker may not be " +
  "appointed under probation more than once with one employer, and a " +
  "passed probation counts within the service period. The text does " +
  "not address a new probation at a new employer.";

function check(input: ProbationOnceInput): void {
  parseIsoDate(input.proposedStartDate, "proposedStartDate");
  if (!Number.isSafeInteger(input.proposedMonths) ||
    input.proposedMonths < 1) {
    throw new EngineError("INVALID_PROBATION_MONTHS",
      "probation months must be a whole number of at least 1",
      { value: String(input.proposedMonths) });
  }
  for (const p of input.priorProbations) {
    parseIsoDate(p.startDate, "priorProbation.startDate");
  }
}

/**
 * Art 9(2) and 9(1): flags a second probation with the same employer
 * and one over the six-month maximum of the employment pack. Pass only
 * the records of the same employer.
 */
export function checkProbationOnce(
  input: ProbationOnceInput,
): Traced<ProbationOnceResult> {
  check(input);
  const pack = packOrNotComputed(input.proposedStartDate);
  if ("computed" in pack) {
    const t = new TraceBuilder();
    t.add({ id: "labour.probation.once", label: "Probation once check",
      formula: "flag when the same employer already had a probation",
      inputs: { proposedStartDate: input.proposedStartDate },
      result: "not computed", rules: [] });
    return { value: { flags: [], priorCountsTowardService: 0,
      wording: WORDING, computed: false, reason: pack.reason },
    trace: t.lines() };
  }
  const once = boolParam(pack, "probationOncePerEmployer", undefined);
  const counts = boolParam(pack, "probationCountsTowardService",
    undefined);
  const max = intParam(selectPack(EMPLOYMENT_PACKS,
    input.proposedStartDate), "empProbationMaxMonths", undefined, 0);
  const flags: ProbationOnceFlag[] = [];
  if (once.v && input.priorProbations.length > 0) {
    flags.push("second-probation-same-employer");
  }
  if (BigInt(input.proposedMonths) > max.v) flags.push("over-maximum-months");
  const passed = counts.v
    ? input.priorProbations.filter((p) => p.passed).length : 0;
  const t = new TraceBuilder();
  t.add({ id: "labour.probation.once", label: "Probation once check",
    formula: "flag when the same employer already had a probation; " +
      "flag when months exceed the maximum",
    inputs: { priorProbations: String(input.priorProbations.length),
      proposedMonths: String(input.proposedMonths) },
    result: flags.length === 0 ? "no flag" : flags.join(", "),
    rules: [once.rule, counts.rule, max.rule] });
  return { value: { flags, priorCountsTowardService: passed,
    wording: WORDING, computed: true, reason: null }, trace: t.lines() };
}
