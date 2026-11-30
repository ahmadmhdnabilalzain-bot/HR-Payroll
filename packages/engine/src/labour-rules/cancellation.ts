import { addDays, parseIsoDate } from "../dates";
import { EngineError } from "../errors";
import { EMPLOYMENT_PACKS } from "../rules/employment-pack";
import type { RulePack } from "../rules/types";
import { settlementDueDate } from "../employment/notice";
import { TraceBuilder } from "../trace";
import type { Traced } from "../trace-types";
import {
  labourPack,
  notComputedKey,
  numOf,
  type NotComputed,
} from "./common";

export type IcpGraceCategory =
  | "long-term-residence"
  | "skilled-or-property-owner"
  | "guarantor-or-host"
  | "other";

const GRACE_KEYS: Record<IcpGraceCategory, string> = {
  "long-term-residence": "icpGraceDaysLongTermResidence",
  "skilled-or-property-owner": "icpGraceDaysSkilledOrPropertyOwner",
  "guarantor-or-host": "icpGraceDaysGuarantorOrHost",
  other: "icpGraceDaysOther",
};

export interface IcpGrace {
  category: IcpGraceCategory;
  days: number;
  /** Set when the residence cancellation date is given. */
  graceEndsOn: string | null;
  /** The ICP fine for staying after the grace, per day, in fils. */
  overstayFinePerDayFils: number;
}

export interface CancellationDue {
  /** DL 33 Art 53: wages and all entitlements within 14 days. */
  duesDueDate: string;
  /** Informational: the worker's residence grace, by category. */
  icpGrace: IcpGrace | null;
  /** "Cancel within N days" has no official number. */
  cancelWithin: NotComputed;
  wording: string;
}

const WORDING = "Cancel the work permit as soon as employment ends. Pay " +
  "all dues within 14 days of the end date (DL 33 Art 53). The " +
  "worker's visa grace is 30 to 180 days by category (ICP).";

function graceOf(pack: RulePack, category: IcpGraceCategory,
  cancelled: string | null, t: TraceBuilder): IcpGrace {
  if (!Object.hasOwn(GRACE_KEYS, category)) {
    throw new EngineError("UNKNOWN_ICP_CATEGORY", "unknown ICP category",
      { value: String(category) });
  }
  const days = numOf(pack, GRACE_KEYS[category]!);
  const fine = numOf(pack, "icpOverstayFinePerDayFils");
  const graceEndsOn = cancelled === null ? null : addDays(cancelled,
    days.v);
  t.add({ id: "labour.cancel.icp-grace", label: "ICP residence grace",
    formula: "residence cancellation date + grace days (information)",
    inputs: { category, cancelled: cancelled ?? "not given" },
    result: graceEndsOn ?? String(days.v), rules: [days.rule, fine.rule] });
  return { category, days: days.v, graceEndsOn,
    overstayFinePerDayFils: fine.v };
}

/**
 * What the research confirms for the end of employment: the dues date
 * (reusing the Art 53 rule of the employment pack) and the ICP grace
 * days as information. The employer's "cancel within N days" has no
 * official number, so it is returned as not computed.
 */
export function cancellationDue(
  endDate: string,
  icp: { category: IcpGraceCategory;
    residenceCancelledOn: string | null } | null = null,
): Traced<CancellationDue> {
  parseIsoDate(endDate, "endDate");
  if (icp !== null && icp.residenceCancelledOn !== null) {
    parseIsoDate(icp.residenceCancelledOn, "residenceCancelledOn");
  }
  const dues = settlementDueDate(endDate, EMPLOYMENT_PACKS);
  const t = new TraceBuilder();
  for (const l of dues.trace) t.add(l);
  const grace = icp === null ? null : graceOf(labourPack(endDate),
    icp.category, icp.residenceCancelledOn, t);
  return { value: { duesDueDate: dues.value, icpGrace: grace,
    cancelWithin: notComputedKey("cancelWithinDays"), wording: WORDING },
  trace: t.lines() };
}
