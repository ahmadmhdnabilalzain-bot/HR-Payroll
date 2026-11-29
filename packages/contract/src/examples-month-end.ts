const ID = "7b1e0f84-0000-4000-8000-000000000e01";
const ENT = "7b1e0f84-0000-4000-8000-000000000e02";
const USER = "7b1e0f84-0000-4000-8000-000000000e03";
const AT = "2026-11-30T08:00:00.000Z";
const HASH = "a".repeat(64);

const pair = { gratuity: "45000.00", leave: "3000.00" };

const plan = {
  period: "2026-11", method: "statutory-entitlement", hash: HASH,
  masked: false, blocked: [], flags: [{ ref: "e-1", code: "NOT_ELIGIBLE",
    reason: "Not in the end-of-service rule for this worker class" }],
  skipped: [], reversals: 0,
  sources: [{ key: "gratuity", status: "unverified",
    note: "Rule pack status shown with the figures" }],
  items: [{ kind: "provision", ruleId: "accrual-run", ruleVersion: 1,
    issues: [], total: "48000.00", lines: [
      { accountCode: "6020", debit: "48000.00", credit: null },
      { accountCode: "2210", debit: null, credit: "45000.00" },
      { accountCode: "2220", debit: null, credit: "3000.00" }] }],
  opening: { gratuity: "0.00", leave: "0.00" }, closing: pair,
};

const run = {
  id: ID, entityId: ENT, period: "2026-11", method: "statutory-entitlement",
  status: "prepared", statusWord: "Waiting for sign-off", planHash: HASH,
  masked: false, opening: { gratuity: "0.00", leave: "0.00" },
  closing: pair, adjustment: "0.00", preparedBy: USER, preparedAt: AT,
  decidedBy: null, decidedAt: null, bookedBy: null, bookedAt: null,
};

const roll = { opening: "0.00", charge: "45000.00", paid: "0.00",
  adjustment: "0.00", closing: "45000.00" };

const schedule = {
  id: ID, entityId: ENT, kind: "prepaid", klass: "software",
  amount: "12000.00", startPeriod: "2026-11", months: 12,
  description: "Annual licence", status: "prepared",
  statusWord: "Waiting for sign-off", preparedBy: USER, preparedAt: AT,
  decidedBy: null, decidedAt: null,
};

/** One valid example per slice E response schema. */
export const MONTH_END_EXAMPLES: Record<string, unknown> = {
  AccrualMethodView: { entityId: ENT, method: "statutory-entitlement" },
  MonthEndPlanView: plan,
  MonthEndPrepared: { id: ID, view: plan },
  MonthEndRunView: run,
  MonthEndRunList: { items: [run] },
  MonthEndBooked: { id: ID, status: "booked", reversed: 0, posted: 1 },
  ProvisionTieOutView: { entityId: ENT, masked: false, rows: [
    { account: "2210", ledger: "45000.00", books: "45000.00",
      difference: "0.00" },
    { account: "2220", ledger: "3000.00", books: "3000.00",
      difference: "0.00" }] },
  ProvisionRollForwardView: { entityId: ENT, masked: false, rows: [
    { period: "2026-11", gratuity: roll, leave: { ...roll,
      charge: "3000.00", closing: "3000.00" } }] },
  ExpenseScheduleView: schedule,
  ExpenseScheduleList: { items: [schedule] },
};
