import type {
  PostingEventType,
  PostingRule,
  RuleLine,
} from "./rules";

/**
 * The month-end rules (slice E). They are proposals, not built in: a
 * holder of manage-rules proposes each one and a different holder signs
 * it off in a step-up session (spec 3.6), so no accrual posts before
 * two people have agreed the accounts. Version 1 of each new rule; the
 * settlement rule is version 2 of the shipped `final-settlement`, which
 * adds the release of the provision the leaver's settlement clears.
 */
const line = (account: string, side: "debit" | "credit",
  term: RuleLine["term"], dimension: RuleLine["dimension"] = "none")
  : RuleLine => ({ account, side, term, dimension });

const EARNINGS: RuleLine[] = [
  line("5010", "debit", "earnings.basic", "department"),
  line("5020", "debit", "earnings.housing-transport", "department"),
  line("5030", "debit", "earnings.other-allowances", "department"),
  line("5040", "debit", "earnings.overtime", "department"),
  line("5090", "debit", "earnings.other-pay", "department"),
];

const SCHEDULE_DEBITS: RuleLine[] = [
  line("6120", "debit", "schedule.software"),
  line("5310", "debit", "schedule.medical-insurance"),
  line("6240", "debit", "schedule.vehicle-insurance"),
  line("6410", "debit", "schedule.government-fees"),
  line("6420", "debit", "schedule.professional-fees"),
];

const rule = (id: string, version: number, event: PostingEventType,
  series: string, lines: RuleLine[]): PostingRule => ({ id, version,
  event, series, effectiveFrom: "2000-01-01", lines });

export const ACCRUAL_RULE_TEMPLATES: readonly PostingRule[] = [
  rule("accrual-provision", 1, "accrual-run", "AC", [
    line("5210", "debit", "accrual.gratuity-up", "department"),
    line("2210", "credit", "accrual.gratuity-up"),
    line("2210", "debit", "accrual.gratuity-down"),
    line("5210", "credit", "accrual.gratuity-down", "department"),
    line("5220", "debit", "accrual.leave-up", "department"),
    line("2220", "credit", "accrual.leave-up"),
    line("2220", "debit", "accrual.leave-down"),
    line("5220", "credit", "accrual.leave-down", "department"),
  ]),
  rule("accrual-actuarial", 1, "accrual-adjustment", "AC", [
    line("5210", "debit", "accrual.actuarial-up"),
    line("2210", "credit", "accrual.actuarial-up"),
    line("2210", "debit", "accrual.actuarial-down"),
    line("5210", "credit", "accrual.actuarial-down"),
  ]),
  rule("payroll-accrual", 1, "payroll-accrual", "AC", [
    ...EARNINGS,
    line("2110", "credit", "accrual.payroll"),
  ]),
  rule("prepaid-release", 1, "prepayment-release", "AC", [
    ...SCHEDULE_DEBITS,
    line("1120", "credit", "schedule.total"),
  ]),
  rule("expense-accrual", 1, "expense-accrual", "AC", [
    ...SCHEDULE_DEBITS,
    line("2020", "credit", "schedule.total"),
  ]),
];

/** Version 2 of the shipped settlement rule: it clears the provision. */
export const SETTLEMENT_RELEASE_RULE: PostingRule = rule(
  "final-settlement", 2, "final-settlement", "PR", [
    line("2210", "debit", "provision.gratuity-held"),
    line("2220", "debit", "provision.leave-held"),
    line("5210", "debit", "settlement.gratuity-short"),
    line("5220", "debit", "settlement.leave-short"),
    line("5210", "credit", "settlement.gratuity-over"),
    line("5220", "credit", "settlement.leave-over"),
    line("2110", "credit", "settlement.net"),
  ]);

/** Every rule slice E needs, in the order they are proposed. */
export const MONTH_END_RULES: readonly PostingRule[] = [
  ...ACCRUAL_RULE_TEMPLATES, SETTLEMENT_RELEASE_RULE];

/** The sources whose journals reverse by themselves next period. */
export const AUTO_REVERSE_SOURCES: readonly string[] = [
  "month-end-payroll", "month-end-expense-accrual"];

/** Where each month-end event is written in the outbox. */
export const MONTH_END_SOURCE: Record<string, string> = {
  "accrual-run": "month-end-provision",
  "accrual-adjustment": "month-end-actuarial",
  "payroll-accrual": "month-end-payroll",
  "prepayment-release": "month-end-prepaid",
  "expense-accrual": "month-end-expense-accrual",
};

