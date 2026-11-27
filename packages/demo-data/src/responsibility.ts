import type { Fils } from "@payroll/engine";
import { EXPENSE_LIMIT } from "./wp9";

/**
 * Who acts on what (owner's verdict, point 19): for each kind of item,
 * the role that owns it (must act), in order when it passes from one
 * to the next, and the roles who are only told. A general manager is
 * not asked about a visa: HR is. Roles use the same words as the "who
 * signs what" table (wpf-signing, `SignRole`), so the two agree: a row
 * here names the same first owner as the signing chain there.
 *
 * Used by the item page (`#/item/<type>/<id>`) and by every Home: a
 * role sees ACTIONS for the items it owns, and only a quiet "HR is
 * handling: N" line for the others (still one click to view).
 */
export type DutyRole = "hr" | "hr-officer" | "gm" | "deputy" |
  "line-manager" | "it" | "it-officer" | "employee";

export const DUTY_ROLE_TEXT: Record<DutyRole, string> = {
  hr: "HR manager", "hr-officer": "HR officer", gm: "General manager",
  deputy: "Head of corporate banking (deputy)",
  "line-manager": "Line manager", it: "IT manager",
  "it-officer": "Systems engineer", employee: "The employee",
};

/** Item kinds, the same words as the web item page's types. */
export type DutyKind = "pay-issue" | "pay-sign-off" | "expiry" |
  "leave" | "expense" | "overtime" | "hiring-request" | "bonus" |
  "commission" | "gov-letter" | "anomaly" | "it-access" | "letter" |
  "request" | "document" | "task" | "notification";

export interface DutyStep {
  role: DutyRole;
  /** The step applies only above this amount (an expense claim). */
  onlyAbove: Fils | null;
}

export interface DutyRow {
  kind: DutyKind;
  label: string;
  /** Who must act, in order (the first is the owner today). */
  owners: DutyStep[];
  /** Who is told; they act only through a next step (nudge, ask). */
  informed: DutyRole[];
  /** One plain sentence: why this role and not another. */
  why: string;
}

const step = (role: DutyRole, onlyAbove: Fils | null = null): DutyStep =>
  ({ role, onlyAbove });

/** The matrix, in the order Setup and the item page show it. */
export const RESPONSIBILITY: readonly DutyRow[] = [
  { kind: "pay-issue", label: "Pay-run issue", owners: [step("hr")],
    informed: ["gm"], why: "HR prepares the run, so HR fixes what " +
      "holds it; the General manager is told because they sign it." },
  { kind: "pay-sign-off", label: "Pay run sign-off",
    owners: [step("gm")], informed: ["hr"], why: "HR prepares, the " +
      "General manager signs: never the same person." },
  { kind: "expiry", label: "Visa, labour card, insurance or Emirates ID",
    owners: [step("hr")], informed: ["line-manager"], why: "Renewals go " +
      "through HR and the PRO; the line manager is told the dates." },
  { kind: "leave", label: "Leave request",
    owners: [step("line-manager"), step("hr")], informed: ["employee"],
    why: "The line manager knows the team's cover; HR books it." },
  { kind: "expense", label: "Expense claim",
    owners: [step("line-manager"), step("hr"),
      step("gm", EXPENSE_LIMIT)], informed: ["employee"],
    why: "The line manager checks the spend, HR checks the receipt, " +
      "and the General manager signs above the limit." },
  { kind: "overtime", label: "Overtime asked for in advance",
    owners: [step("gm")], informed: ["line-manager", "hr"],
    why: "Overtime is a cost the General manager signs ahead." },
  { kind: "hiring-request", label: "Hiring request",
    owners: [step("hr"), step("gm")], informed: ["line-manager"],
    why: "HR checks the budget and grade; the General manager signs." },
  { kind: "bonus", label: "Bonus run", owners: [step("gm")],
    informed: ["hr"], why: "Variable pay is signed by the General " +
      "manager." },
  { kind: "commission", label: "Sales commission",
    owners: [step("gm")], informed: ["hr"], why: "Variable pay is " +
      "signed by the General manager." },
  { kind: "gov-letter", label: "Government letter", owners: [step("hr")],
    informed: ["gm"], why: "HR answers the authorities and keeps the " +
      "General manager told." },
  { kind: "anomaly", label: "Pay check flagged", owners: [step("hr")],
    informed: [], why: "HR reviews a figure that moved before it is " +
      "paid." },
  { kind: "it-access", label: "System access", owners: [step("it")],
    informed: ["line-manager"], why: "IT gives and takes back access; " +
      "IT never sees pay." },
  { kind: "letter", label: "Letter request", owners: [step("hr")],
    informed: ["employee"], why: "HR writes letters; some also need " +
      "the General manager's signature (who signs what)." },
  { kind: "request", label: "Request to HR", owners: [step("hr")],
    informed: ["employee"], why: "HR answers questions about pay and " +
      "records." },
  { kind: "document", label: "Document to sign", owners: [step("hr")],
    informed: ["employee"], why: "HR sends documents and chases " +
      "signatures." },
  { kind: "task", label: "Task", owners: [step("employee")],
    informed: [], why: "A task belongs to the person it was given to." },
  { kind: "notification", label: "Notification", owners: [step("hr")],
    informed: [], why: "A notification opens the item it is about." },
];

export function dutyOf(kind: DutyKind): DutyRow {
  return RESPONSIBILITY.find((r) => r.kind === kind) ??
    RESPONSIBILITY[0]!;
}

/** The roles that must act, given the amount when it matters. */
export function ownersFor(kind: DutyKind, amount: Fils | null = null):
  DutyRole[] {
  return dutyOf(kind).owners.filter((s) => s.onlyAbove === null ||
    (amount !== null && amount > s.onlyAbove)).map((s) => s.role);
}
