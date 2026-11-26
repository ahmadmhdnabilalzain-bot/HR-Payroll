import { z } from "zod";
import { Id, IsoDate, listOf, Money, SignedMoney } from "../primitives";
import { RuleStatusSchema } from "./parameters";
import { CT_NOTE, TAX_NOT_ADVICE } from "./statements";

export const CtAdjustment = z.object({
  label: z.string().trim().min(1).max(120),
  amount: Money,
  effect: z.enum(["add", "deduct"]),
});

/** Company-entered accounting figures (Ruling 19); sealed at rest. */
export const CtWorksheetInputs = z.object({
  accountingProfit: SignedMoney,
  adjustments: z.array(CtAdjustment).max(50),
  revenue: Money,
  sbr: z.object({
    elected: z.boolean(),
    revenueWithinThresholdInPriorPeriods: z.boolean().nullable(),
    qualifyingFreeZoneOrMneMember: z.boolean().nullable(),
  }),
  /** The company's own date while the relief end is unsourced. */
  sbrLastPeriodEndOverride: IsoDate.nullable(),
});
export type CtWorksheetInputs = z.infer<typeof CtWorksheetInputs>;

export const CtWorksheetCreate = z.object({
  periodStart: IsoDate,
  periodEnd: IsoDate,
});

export const SbrStatus = z.enum(["not-elected", "conditions-met",
  "condition-not-met", "not-assessed"]);

export const CtRule = z.object({
  key: z.string(),
  value: z.string().nullable(),
  status: RuleStatusSchema,
  overridden: z.boolean(),
});

export const CtResult = z.object({
  taxableIncome: Money,
  periodLoss: Money,
  zeroBandPortion: Money,
  mainBandPortion: Money,
  taxBeforeRelief: Money,
  sbrStatus: SbrStatus,
  sbrReasons: z.array(z.string()),
  /** null while the relief is not assessed (never "0.00"). */
  taxAfterRelief: Money.nullable(),
  dueDate: IsoDate,
  notComputed: z.array(z.string()),
  rules: z.array(CtRule),
});

export const CtWorksheet = z.object({
  id: Id,
  periodStart: IsoDate,
  periodEnd: IsoDate,
  status: z.enum(["draft", "final"]),
  version: z.number().int().min(0),
  inputs: CtWorksheetInputs.nullable(),
  result: CtResult.nullable(),
  note: z.literal(CT_NOTE),
  disclaimer: z.literal(TAX_NOT_ADVICE),
});
export type CtWorksheet = z.infer<typeof CtWorksheet>;

export const CtWorksheetList = listOf(CtWorksheet);

export const CtWorksheetUpdate = z.object({
  inputs: CtWorksheetInputs,
  expectedVersion: z.number().int().min(0),
});
export type CtWorksheetUpdate = z.infer<typeof CtWorksheetUpdate>;
