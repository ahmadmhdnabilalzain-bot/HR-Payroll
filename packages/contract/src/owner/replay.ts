import { z } from "zod";
import { Id, Money, Period, SignedMoney } from "../primitives";
import { RuleStatus } from "../trace";

/** Plan 11 Task 4: what-if and rule-change replay (F2). */
export const ReplayChange = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("rule"),
    packId: z.enum(["ae-payroll", "ae-gratuity"]),
    key: z.string().min(1).max(64),
    newValue: z.union([z.number(), z.string().max(64), z.boolean()]) }),
  z.object({ kind: z.literal("raise"), bps: z.number().int().min(1)
    .max(10000), employeeIds: z.array(Id).min(1).max(500).optional() }),
]);
export type ReplayChange = z.infer<typeof ReplayChange>;

export const ReplayRequest = z.object({ change: ReplayChange });
export type ReplayRequest = z.infer<typeof ReplayRequest>;

export const REPLAY_STATEMENT = "HYPOTHETICAL. Recomputed by the " +
  "payroll engine from this run's stored inputs with one change. " +
  "Nothing was paid, saved or sent. Rows that do not match what was " +
  "paid say so.";

export const ReplayNotReplayedCode = z.enum(["GCC_NATIONAL_NOT_MODELLED",
  "GPSSA_INPUT_NOT_STORED", "ABSENCE_DATES_NOT_STORED", "ENGINE_REFUSED"]);
export type ReplayNotReplayedCode = z.infer<typeof ReplayNotReplayedCode>;

const Pair = z.object({ gross: Money, net: Money });

export const ReplayRow = z.object({
  employeeId: Id,
  employeeName: z.string(),
  status: z.enum(["replayed", "not-replayed"]),
  code: ReplayNotReplayedCode.nullable(),
  engineCode: z.string().nullable(),
  paidGross: Money,
  before: Pair.nullable(),
  after: Pair.nullable(),
  delta: z.object({ gross: SignedMoney, net: SignedMoney }).nullable(),
  baselineMatchesPaid: z.boolean().nullable(),
  changedLines: z.array(z.object({ traceId: z.string(), before: Money,
    after: Money })),
  settlement: z.object({
    status: z.enum(["none", "not-affected", "replayed", "refused"]),
    before: Money.nullable(),
    after: Money.nullable(),
    delta: SignedMoney.nullable(),
  }),
});
export type ReplayRow = z.infer<typeof ReplayRow>;

const ParamValue = z.union([z.number(), z.string(), z.boolean(),
  z.null()]);

export const ReplayResult = z.object({
  hypothetical: z.literal(true),
  label: z.literal("HYPOTHETICAL"),
  statement: z.literal(REPLAY_STATEMENT),
  runId: Id,
  period: Period,
  change: ReplayChange,
  param: z.object({
    from: z.object({ value: ParamValue, status: RuleStatus }),
    to: z.object({ value: ParamValue, status: z.literal("hypothetical") }),
  }).nullable(),
  rows: z.array(ReplayRow),
  totals: z.object({ before: Money, after: Money, delta: SignedMoney,
    replayedCount: z.number().int().min(0),
    notReplayedCount: z.number().int().min(0) }),
});
export type ReplayResult = z.infer<typeof ReplayResult>;
