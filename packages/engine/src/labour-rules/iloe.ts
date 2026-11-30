import { parseIsoDate } from "../dates";
import { EngineError } from "../errors";
import { addMonthsClamped } from "../employment/calendar";
import { fils, type Fils } from "../money";
import { TraceBuilder } from "../trace";
import type { Traced } from "../trace-types";
import {
  labourPack,
  notComputedKey,
  notComputed,
  numOf,
  packOrNotComputed,
  textOf,
  type NotComputed,
} from "./common";

export type IloeCategory = "A" | "B";

export interface IloePremium {
  category: IloeCategory;
  /** The monthly amount in the notice; VAT is added and not computed. */
  monthlyFils: Fils;
  yearlyFils: Fils;
  plusVat: true;
  maxMonthlyBenefitFils: Fils;
  asOf: "the 2023 MOHRE notice";
  wording: string;
}

const WORDING = "As of the 2023 MOHRE notice, the subscription amounts " +
  "in the notice are AED 5 (Category A, basic salary AED 16,000 or " +
  "below) or AED 10 (Category B, above) a month plus VAT. Who must pay " +
  "is not confirmed here. Not a payslip deduction.";

/**
 * The ILOE subscription amount in the 2023 notice, by the worker's
 * monthly basic salary. The engine adds no deduction and no VAT, and
 * does not say who pays: no official text read puts it on the employer.
 */
export function iloePremium(monthlyBasicSalary: Fils,
  onDate: string): Traced<IloePremium> {
  parseIsoDate(onDate, "onDate");
  if (monthlyBasicSalary <= 0n) {
    throw new EngineError("INVALID_AMOUNT",
      "the monthly basic salary must be above 0",
      { value: String(monthlyBasicSalary) });
  }
  const pack = labourPack(onDate);
  const limit = numOf(pack, "iloeCategoryAMaxBasicFils");
  const a = monthlyBasicSalary <= BigInt(limit.v);
  const side = a ? "A" : "B";
  const monthly = numOf(pack, `iloeCategory${side}MonthlyFils`);
  const yearly = numOf(pack, `iloeCategory${side}YearlyFils`);
  const benefit = numOf(pack, `iloeCategory${side}MaxMonthlyBenefitFils`);
  const t = new TraceBuilder();
  t.add({ id: "labour.iloe.premium", label: "ILOE subscription amount",
    formula: "Category A when basic salary <= limit, else Category B",
    inputs: { monthlyBasicSalary: String(monthlyBasicSalary) },
    result: `${side}: ${monthly.v} fils a month plus VAT`,
    rules: [limit.rule, monthly.rule, yearly.rule, benefit.rule] });
  return { value: { category: side, monthlyFils: fils(BigInt(monthly.v)),
    yearlyFils: fils(BigInt(yearly.v)), plusVat: true,
    maxMonthlyBenefitFils: fils(BigInt(benefit.v)),
    asOf: "the 2023 MOHRE notice", wording: WORDING }, trace: t.lines() };
}

export interface IloeNotes {
  /** AED 400 for not subscribing (informational). */
  nonSubscriptionFineFils: Fils;
  windowMonths: number;
  employerDuty: NotComputed;
  asOf: "the 2023 MOHRE notice";
}

/** The informational ILOE figures of the 2023 MOHRE notice. */
export function iloeNotes(onDate: string): Traced<IloeNotes> {
  const pack = labourPack(onDate);
  const fine = numOf(pack, "iloeNonSubscriptionFineFils");
  const months = numOf(pack, "iloeSubscribeWithinMonths");
  const t = new TraceBuilder();
  t.add({ id: "labour.iloe.notes", label: "ILOE notice figures",
    formula: "values of the 2023 MOHRE notice (information)",
    inputs: { onDate }, result: `fine ${fine.v} fils, ${months.v} months`,
    rules: [fine.rule, months.rule] });
  return { value: { nonSubscriptionFineFils: fils(BigInt(fine.v)),
    windowMonths: months.v, employerDuty: notComputedKey("iloeEmployerDuty"),
    asOf: "the 2023 MOHRE notice" }, trace: t.lines() };
}

/**
 * The end of the four months to subscribe for a work permit received
 * after 1 October 2023 (the 2023 MOHRE notice). Earlier permits fall
 * under the original deadline, which is not computed here.
 */
export function iloeSubscribeBy(permitReceivedOn: string):
  Traced<{ computed: true; date: string } | NotComputed> {
  parseIsoDate(permitReceivedOn, "permitReceivedOn");
  const pack = packOrNotComputed(permitReceivedOn);
  if ("reason" in pack) {
    const n = new TraceBuilder();
    n.add({ id: "labour.iloe.window", label: "ILOE window",
      formula: "only permits received after the notice date",
      inputs: { permitReceivedOn }, result: "not computed", rules: [] });
    return { value: pack, trace: n.lines() };
  }
  const after = textOf(pack, "iloeNewPermitsAfter");
  const months = numOf(pack, "iloeSubscribeWithinMonths");
  const t = new TraceBuilder();
  const rules = [after.rule, months.rule];
  if (permitReceivedOn <= after.v) {
    t.add({ id: "labour.iloe.window", label: "ILOE window",
      formula: "only permits received after the notice date",
      inputs: { permitReceivedOn }, result: "not computed", rules });
    return { value: notComputed("the notice covers permits received " +
      "after 1 October 2023; the original deadline for earlier " +
      "workers ended in October 2023"), trace: t.lines() };
  }
  const date = addMonthsClamped(permitReceivedOn, months.v);
  t.add({ id: "labour.iloe.window", label: "ILOE window",
    formula: "permit received date + months (clamped)",
    inputs: { permitReceivedOn }, result: date, rules });
  return { value: { computed: true, date }, trace: t.lines() };
}
