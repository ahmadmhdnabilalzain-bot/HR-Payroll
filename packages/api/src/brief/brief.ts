import {
  BRIEF_STATEMENT,
  BriefKind,
  type BriefItem,
  type ComplianceScore,
  type Deadline,
  type OwnerBrief,
  type Period,
} from "@payroll/contract";
import { fils, type Fils } from "@payroll/engine";
import { toMoney, toSignedMoney } from "../db/money";
import { daysBetween } from "../deadlines/status";
import type { LiabilityRow } from "../reports/datasets";

/** Product default, not law: "soon" is within 14 days. */
export const BRIEF_SOON_DAYS = 14;

export interface BriefFacts {
  asOf: string;
  role: "owner" | "hr";
  draftRuns: { id: string; status: "clear" | "needs-review" | "blocked";
    openFindings: number }[];
  approvalsWaiting: number;
  correctionsPending: number;
  deadlines: Deadline[];
  compliance: ComplianceScore;
  readinessOpen: number;
  payroll: { period: Period | null; gross: Fils | null;
    previousGross: Fils | null; headcount: number; joiners: number;
    leavers: number };
  liability: LiabilityRow[];
}

const SEVERITY = ["act-now", "this-week", "fyi"] as const;

function item(kind: BriefItem["kind"], severity: BriefItem["severity"],
  title: string, count: number, routeId: string,
  params: Record<string, string> = {}): BriefItem[] {
  return count < 1 ? [] : [{ kind, severity, title, count,
    link: { routeId, params } }];
}

function runItems(f: BriefFacts): BriefItem[] {
  const runs = f.draftRuns;
  const allClear = runs.length > 0 && runs.every((r) => r.status === "clear");
  const first = runs[0]?.id;
  const open = runs.filter((r) => r.status !== "clear");
  return [
    ...(f.role !== "owner" ? [] : item("pay-run-approval",
      allClear ? "act-now" : "this-week", "Pay runs waiting for approval",
      runs.length, "getPayRun", first === undefined ? {} : { id: first })),
    ...item("gate-review", "act-now", "Pre-pay checks to review",
      open.reduce((n, r) => n + r.openFindings, 0), "getPayRunGate",
      open[0] === undefined ? {} : { id: open[0].id }),
  ];
}

function deadlineItems(f: BriefFacts): BriefItem[] {
  const overdue = f.deadlines.filter((d) => d.status === "overdue");
  const soon = f.deadlines.filter((d) => (d.status === "upcoming" ||
    d.status === "due-soon") && daysBetween(f.asOf, d.dueDate) >= 0 &&
    daysBetween(f.asOf, d.dueDate) <= BRIEF_SOON_DAYS);
  return [...item("deadline-overdue", "act-now",
    "No payment recorded by the due date", overdue.length, "listDeadlines"),
  ...item("deadline-soon", "this-week", "Deadlines in the next " +
    `${BRIEF_SOON_DAYS} days`, soon.length, "listDeadlines")];
}

function decisions(f: BriefFacts): BriefItem[] {
  const all = [...runItems(f),
    ...item("approvals-waiting", "this-week", "Approvals waiting for you",
      f.approvalsWaiting, "approvalInbox"),
    ...item("correction-pending", "this-week", "Pay run corrections " +
      "waiting", f.correctionsPending, "listCorrections"),
    ...deadlineItems(f),
    ...item("compliance-failed", "this-week", "Checks that failed",
      f.compliance.score.failed, "getComplianceScore"),
    ...item("readiness-open", "fyi", "Audit readiness items open",
      f.readinessOpen, "getAuditReadiness")];
  const rank = (i: BriefItem) => SEVERITY.indexOf(i.severity) * 100 +
    BriefKind.options.indexOf(i.kind);
  return all.sort((a, b) => rank(a) - rank(b));
}

function liability(f: BriefFacts): OwnerBrief["gratuityLiability"] {
  const done = f.liability.filter((r) => r.status === "computed" &&
    r.gratuity !== null);
  const total = fils(done.reduce((n, r) => n + r.gratuity!, 0n));
  return { asOf: f.asOf, total: done.length === 0 ? null : toMoney(total),
    computedCount: done.length,
    notComputedCount: f.liability.length - done.length };
}

/** Pure: the brief from loaded facts; amounts written once here. */
export function buildBrief(f: BriefFacts): OwnerBrief {
  const p = f.payroll;
  const both = p.gross !== null && p.previousGross !== null;
  return { asOf: f.asOf, role: f.role, decisions: decisions(f),
    deadlines: f.deadlines,
    compliance: { score: f.compliance.score,
      exposure: f.compliance.exposure },
    payroll: { period: p.period,
      gross: p.gross === null ? null : toMoney(p.gross),
      previousGross: p.previousGross === null ? null
        : toMoney(p.previousGross),
      delta: both ? toSignedMoney(fils(p.gross! - p.previousGross!)) : null,
      headcount: p.headcount, joiners: p.joiners, leavers: p.leavers },
    gratuityLiability: liability(f), statement: BRIEF_STATEMENT };
}
