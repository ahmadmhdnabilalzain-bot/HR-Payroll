import { BONUS_NOTE, PAY_INPUT_NOTE } from "./bonus";
import { IDS } from "./examples-people";

/** Example ids for Plan 10's bonus records. All invented. */
const BONUS_IDS = {
  cycle: "00000000-0000-4000-8000-000000000a11",
  appraisal: "00000000-0000-4000-8000-000000000a12",
  proposal: "00000000-0000-4000-8000-0000000000ab",
} as const;

const AT = "2026-03-01T08:00:00Z";
const period = { year: 2026, month: 4 };

const plan = {
  bpsByRating: [{ rating: 1, bps: 0 }, { rating: 2, bps: 5000 }],
  rounding: "HALF_UP", payPeriod: period, label: "2026 bonus",
  cycleId: BONUS_IDS.cycle, basis: "monthly-basic", locked: false,
  updatedBy: IDS.user, updatedAt: AT,
};

const proposal = {
  id: BONUS_IDS.proposal, cycleId: BONUS_IDS.cycle,
  appraisalId: BONUS_IDS.appraisal,
  employee: { employeeId: IDS.employee, name: "Example Person" },
  rating: 2, amount: "2000.00", kind: "plan", status: "proposed",
  payCode: "bonus-0000000000ab", payPeriod: period, label: "2026 bonus",
  trace: [{ id: "bonus.proposal", label: "Proposed bonus (company plan)",
    formula: "monthly basic x bps / 10000", inputs: { rating: "2",
      bps: "5000", basicMonthly: "AED 4,000.00", salaryVersion: "1",
      rounding: "HALF_UP" }, result: "AED 2,000.00", rules: [] }],
  proposedBy: IDS.user, editedBy: null, approvedBy: null, approvedAt: null,
  payRunId: null, note: BONUS_NOTE,
};

/** One valid example per Task 6 response schema. */
export const BONUS_EXAMPLES: Readonly<Record<string, unknown>> = {
  BonusPlan: plan,
  BonusProposal: proposal,
  BonusProposalList: { items: [proposal] },
  BonusGenerateResult: { created: [proposal], existing: [], skipped: [] },
  BonusPayInputList: { items: [{ proposalId: BONUS_IDS.proposal,
    entry: { employeeId: IDS.employee, oneOffs: [{
      code: "bonus-0000000000ab", label: "2026 bonus", amount: "2000.00",
      sifBucket: "otherAllowances" }] }, note: PAY_INPUT_NOTE }] },
};
