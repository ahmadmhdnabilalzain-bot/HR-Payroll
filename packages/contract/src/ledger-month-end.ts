import { z } from "zod";
import { BLOCKED_REASON_CODES } from "./errors-month-end";
import { PERIOD_SHAPE } from "./ledger-journal";
import { LedgerMoney } from "./ledger-money";
import { Id, Money, Timestamp, listOf, text } from "./primitives";

/**
 * Wire types for the month end (finance slice E, spec 3.4 and 3.6).
 * The client never sends people, pay or balances: the server reads
 * them. A month end is prepared (the dry run is kept), signed off by a
 * second person in a step-up session and booked; it is declined, never
 * edited. Every amount that rests on pay is withheld (null) from a
 * reader without view-pay-cost, and so is every total of it.
 */
export const ACCRUAL_METHOD_LIST = ["statutory-entitlement",
  "accrue-from-joining", "actuarial-supplied"] as const;
export const AccrualMethodName = z.enum(ACCRUAL_METHOD_LIST);
export type AccrualMethodName = z.infer<typeof AccrualMethodName>;

export const SCHEDULE_CLASS_LIST = ["software", "medical-insurance",
  "vehicle-insurance", "government-fees", "professional-fees"] as const;
export const SCHEDULE_KIND_LIST = ["prepaid", "accrued"] as const;

export const MONTH_END_STATUS_LIST = ["prepared", "signed-off", "booked",
  "declined"] as const;
export const MonthEndStatus = z.enum(MONTH_END_STATUS_LIST);
export type MonthEndStatus = z.infer<typeof MonthEndStatus>;

/** What each state is called on screen (sign off, book, decline). */
export const MONTH_END_STATUS_WORDS: Readonly<Record<MonthEndStatus,
  string>> = {
  prepared: "Waiting for sign-off",
  "signed-off": "Signed off, waiting to be booked",
  booked: "Booked",
  declined: "Declined",
};

export const SCHEDULE_STATUS_LIST = ["prepared", "active", "cancelled"] as
  const;
export const SCHEDULE_STATUS_WORDS: Readonly<Record<
  (typeof SCHEDULE_STATUS_LIST)[number], string>> = {
  prepared: "Waiting for sign-off",
  active: "Signed off, running",
  cancelled: "Declined or stopped",
};

const MonthShape = z.string().regex(PERIOD_SHAPE);
const Hash = z.string().regex(/^[0-9a-f]{64}$/);

export const AccrualMethodSet = z.object({
  entityId: Id,
  method: AccrualMethodName,
});
export const AccrualMethodView = z.object({
  entityId: Id,
  /** Null until a method is set: there is no default. */
  method: AccrualMethodName.nullable(),
});

export const MonthEndQuery = z.object({
  entityId: Id,
  period: MonthShape,
  /** The auditor's figure; the actuarial method only. */
  suppliedGratuity: Money.optional(),
});
export const MonthEndPrepare = MonthEndQuery;
export const MonthEndSignOff = z.object({
  /** The hash of the plan that was prepared, as shown to the signer. */
  planHash: Hash,
});

const Pair = z.object({ gratuity: LedgerMoney, leave: LedgerMoney });

/**
 * A person the month end flagged or left out. A reader without
 * view-pay-cost gets `ref` and `reason` as null: the code and the
 * count stay, the person does not (the flag can say a person is a
 * national, or joined or left in the month).
 */
const PlanFlag = z.object({
  ref: z.string().nullable(), code: z.string(),
  reason: z.string().nullable() });

export const MonthEndPlanItem = z.object({
  kind: z.enum(["provision", "actuarial", "payroll", "prepaid",
    "accrued"]),
  ruleId: z.string().nullable(),
  ruleVersion: z.number().int().nullable(),
  issues: z.array(z.string()),
  /** Null when the item rests on pay and the reader may not see it. */
  total: LedgerMoney.nullable(),
  lines: z.array(z.object({ accountCode: z.string(),
    debit: LedgerMoney.nullable(), credit: LedgerMoney.nullable() })),
});

/** One reason, a stable code (see BLOCKED_REASON_CODES). */
export const MonthEndBlocked = z.object({
  code: z.enum(BLOCKED_REASON_CODES),
  item: z.enum(["provision", "actuarial", "payroll", "prepaid",
    "accrued"]).nullable(),
  detail: z.string().nullable(),
});
export type MonthEndBlocked = z.infer<typeof MonthEndBlocked>;

export const MonthEndPlanView = z.object({
  period: MonthShape,
  method: AccrualMethodName.nullable(),
  hash: Hash,
  masked: z.boolean(),
  /** Why the month end cannot go on, as codes; empty when it can. */
  blocked: z.array(MonthEndBlocked),
  flags: z.array(PlanFlag),
  skipped: z.array(PlanFlag),
  reversals: z.number().int().min(0),
  sources: z.array(z.object({ key: z.string(), status: z.string(),
    note: z.string() })),
  items: z.array(MonthEndPlanItem),
  opening: Pair.nullable(),
  closing: Pair.nullable(),
});

export const MonthEndPrepared = z.object({
  id: Id,
  view: MonthEndPlanView,
});

export const MonthEndRunView = z.object({
  id: Id,
  entityId: Id,
  period: MonthShape,
  method: AccrualMethodName.nullable(),
  status: MonthEndStatus,
  statusWord: z.string(),
  planHash: Hash,
  masked: z.boolean(),
  opening: Pair.nullable(),
  closing: Pair.nullable(),
  /** The actuarial figure less the computed entitlement (signed). */
  adjustment: LedgerMoney.nullable(),
  preparedBy: Id,
  preparedAt: Timestamp,
  decidedBy: Id.nullable(),
  decidedAt: Timestamp.nullable(),
  bookedBy: Id.nullable(),
  bookedAt: Timestamp.nullable(),
});
export type MonthEndRunView = z.infer<typeof MonthEndRunView>;
export const MonthEndRunList = listOf(MonthEndRunView);

export const MonthEndBooked = z.object({
  id: Id,
  status: z.literal("booked"),
  /** Accruals of the month before that were reversed. */
  reversed: z.number().int().min(0),
  /** Month-end journals posted. */
  posted: z.number().int().min(0),
});

const TieRow = z.object({
  account: z.string(),
  ledger: LedgerMoney,
  books: LedgerMoney,
  /** Signed: ledger less books. */
  difference: LedgerMoney,
});
export const ProvisionTieOutView = z.object({
  entityId: Id,
  masked: z.boolean(),
  rows: z.array(TieRow),
});

const Roll = z.object({
  opening: LedgerMoney, charge: LedgerMoney, paid: LedgerMoney,
  adjustment: LedgerMoney, closing: LedgerMoney,
});
export const ProvisionRollForwardView = z.object({
  entityId: Id,
  masked: z.boolean(),
  rows: z.array(z.object({ period: MonthShape, gratuity: Roll,
    leave: Roll })),
});

export const ExpenseScheduleCreate = z.object({
  entityId: Id,
  kind: z.enum(SCHEDULE_KIND_LIST),
  klass: z.enum(SCHEDULE_CLASS_LIST),
  /** Prepaid: the whole amount. Accrued: the amount each month. */
  amount: Money,
  startPeriod: MonthShape,
  months: z.number().int().min(1).max(120),
  description: text(1, 120),
});
export const ExpenseScheduleDecision = z.object({
  decision: z.enum(["sign-off", "decline"]),
});
export const ExpenseScheduleView = z.object({
  id: Id,
  entityId: Id,
  kind: z.enum(SCHEDULE_KIND_LIST),
  klass: z.enum(SCHEDULE_CLASS_LIST),
  amount: Money,
  startPeriod: MonthShape,
  months: z.number().int(),
  description: z.string(),
  status: z.enum(SCHEDULE_STATUS_LIST),
  statusWord: z.string(),
  preparedBy: Id,
  preparedAt: Timestamp,
  decidedBy: Id.nullable(),
  decidedAt: Timestamp.nullable(),
});
export type ExpenseScheduleView = z.infer<typeof ExpenseScheduleView>;
export const ExpenseScheduleList = listOf(ExpenseScheduleView);
