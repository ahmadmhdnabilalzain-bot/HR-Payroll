import { IDS } from "./examples-people";

/** Example ids for the warnings records. All invented. */
export const WARNING_IDS = {
  case: "00000000-0000-4000-8000-000000002115",
  justification: "00000000-0000-4000-8000-000000002117",
} as const;

const AT = "2026-03-01T08:00:00Z";

const sanction = {
  kind: "suspension", days: 3, note: null,
  check: { status: "checked", over: false, limitDays: 14,
    limitSource: "quoted-law", limitSourceText: "Decree-Law 33/2021 Art " +
    "39(1)(d), quoted in docs/research/2026-11-29-uae-warnings-" +
    "discipline.md section 2.1", reason: "suspension-pay-open",
  amount: { status: "not-computed", reason: "suspension-pay-open" } },
  enteredBy: IDS.user, enteredAt: AT,
};

const warningCase = {
  id: WARNING_IDS.case, reference: "WRN-2026-0001",
  employeeId: IDS.employee, ruleId: "late", rung: "caution",
  nextRung: "warning", ladderEnded: false,
  evidence: ["2026-02-02", "2026-02-09", "2026-02-16"], threshold: 3,
  windowDays: 30, status: "issued", bookedOn: "2026-02-20",
  bookedBy: IDS.user,
  letter: { en: "Disciplinary notice: written caution",
    ar: "إشعار تأديبي: لفت نظر كتابي" }, edited: false, reason: "",
  statement: { text: "I was held up on the road.", on: "2026-02-22",
    by: IDS.user, forPerson: true },
  issuedOn: "2026-02-24", grievance: null, outcome: null,
  sanction, imposeLeft: 38,
  events: [{ kind: "booked", on: "2026-02-20", by: IDS.user },
    { kind: "statement", on: "2026-02-22", by: IDS.user },
    { kind: "issued", on: "2026-02-24", by: IDS.user }],
  createdAt: AT,
};

const settings = {
  rules: [
    { id: "late", enabled: true, threshold: 3, windowDays: 30 },
    { id: "absence", enabled: false, threshold: 1, windowDays: 30 },
    { id: "short", enabled: false, threshold: 3, windowDays: 30 },
  ],
  ladder: ["caution", "warning", "warning"], ladderDays: 365,
  standardMinutes: 480, discoverDays: 30, imposeDays: 60,
  templates: { caution: null, warning: null }, version: 1,
  updatedBy: IDS.user, updatedAt: AT,
  deduction: { status: "asked-for",
    cap: { capDays: null, capPercent: null }, version: 0,
    enteredBy: null, enteredAt: null },
  suspension: { maxDays: 14, source: sanction.check.limitSourceText },
};

const suggestion = {
  employeeId: IDS.employee, ruleId: "late",
  facts: [{ date: "2026-02-02", minutes: 12 },
    { date: "2026-02-09", minutes: 20 }, { date: "2026-02-16", minutes: 9 }],
  threshold: 3, windowDays: 30, rung: "caution", nextRung: "warning",
  ladderEnded: false, lastDate: "2026-02-16", discoverLeft: 14,
};

const justification = {
  id: WARNING_IDS.justification, employeeId: IDS.employee,
  date: "2026-02-09", factKind: "late",
  reason: "A road closure delayed the bus.", status: "accepted",
  submittedBy: IDS.user, submittedByRole: "employee", submittedAt: AT,
  decidedBy: IDS.user, decidedAt: AT, decisionNote: null,
};

/** One example per warnings response schema. */
export const WARNING_EXAMPLES: Readonly<Record<string, unknown>> = {
  WarningSettings: settings,
  WarningSuggestionList: { items: [suggestion] },
  WarningCase: warningCase,
  WarningCaseList: { items: [warningCase] },
  DayJustification: justification,
  DayJustificationList: { items: [justification] },
};
