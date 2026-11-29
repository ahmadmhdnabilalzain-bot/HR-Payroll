import type { DemoData, Issue, Severity } from "./data/types";
import type { DemoState, Role } from "./state";
import { personFor } from "./time-off";

const RANK: Record<Severity, number> = { error: 0, warning: 1, info: 2 };

/** Only kind "issue" is a problem to fix before approval. */
export const actionable = (i: Issue): boolean => i.kind === "issue";

/** Open until settled; bank issues leave the data when an IBAN passes. */
export function isOpen(_d: DemoData, s: DemoState, i: Issue): boolean {
  return actionable(i) && s.resolved[i.id] === undefined;
}

/** Open first (most serious first), then settled, in a stable order. */
export function openThenSettled(d: DemoData, s: DemoState): Issue[] {
  return d.issues().filter(actionable).map((i, n) => ({ i, n,
    g: isOpen(d, s, i) ? 0 : 1 }))
    .sort((a, b) => a.g - b.g || RANK[a.i.severity] - RANK[b.i.severity] ||
      a.n - b.n).map(({ i }) => i);
}

export function openIssues(d: DemoData, s: DemoState): Issue[] {
  return openThenSettled(d, s).filter((i) => isOpen(d, s, i));
}

/** Client setup to confirm (pension fund, settlement inputs). */
export function confirmations(d: DemoData): Issue[] {
  return d.issues().filter((i) => i.kind === "needs-confirmation");
}

/** Context shown once, quietly (the invented demo bank code). */
export function notes(d: DemoData): Issue[] {
  return d.issues().filter((i) => i.kind === "note");
}

/**
 * The person behind a role: HR prepared the run, the GM checks it; the
 * manager and employee views are people from the data (time-off.ts).
 */
export function personOf(d: DemoData, role: Role): string {
  return personFor(d, role);
}

export function runApprovalId(d: DemoData): string | null {
  return d.approvalsInbox().find((a) => a.kind === "pay-run")?.id ?? null;
}

/**
 * Who still holds the run back: an account number that fails its check
 * digits (the file would be rejected). Sign-off stays disabled, with
 * this reason, until it is empty. A person with no payment account at
 * all does NOT hold the run (LEDGER 24bj item 2): they are held out of
 * the file and flagged (`heldOutNoAccount`), and the run goes on.
 */
export function approvalBlockedBy(d: DemoData, _s: DemoState)
  : string[] {
  return [...new Set(d.badIbanIds())];
}

/** People with no payment account: out of the file, flagged, and never
 * a reason to hold the whole run (LEDGER 24bj item 2). */
export function heldOutNoAccount(d: DemoData): string[] {
  return [...new Set(d.heldIds())];
}

/** Everyone whose account HR still has to fix (held out or failing the
 * check): the Fix step's list. Only the failing ones hold the run. */
export function accountsToFix(d: DemoData): string[] {
  return [...new Set([...d.heldIds(), ...d.badIbanIds()])];
}

/** The open issue that blocks approval for one person, if any. */
export function isBlocking(i: Issue): boolean {
  return i.code === "SIF_HELD_NO_IBAN" || i.code === "IBAN_CHECKSUM";
}

/** "declined": the GM sent the run back to HR (undo restores it). */
export type RunPhase = "bank-details" | "approve" | "file" | "declined";

export function runPhase(d: DemoData, s: DemoState): RunPhase {
  const run = runApprovalId(d);
  if (run !== null && s.decided[run] === "approve") return "file";
  if (run !== null && s.decided[run] === "decline") return "declined";
  return approvalBlockedBy(d, s).length > 0 ? "bank-details" : "approve";
}

/** The same four steps as the Pay run page (payrun/model.ts). */
export type StepId = "review" | "fix" | "approve" | "pay";
export type StepState = "done" | "now" | "next";

export interface Step {
  id: StepId;
  date: string;
  state: StepState;
}

/**
 * The pay month as four dated steps, the Pay run page's own: Review
 * (inputs closed on the cut-off), Fix (current while a payslip is held
 * out), Sign off, then Pay (the salary file, paid on payday). Review
 * items never hold it back.
 */
export function steps(d: DemoData, s: DemoState): Step[] {
  const c = d.payCalendar();
  const phase = runPhase(d, s);
  const now: StepId = phase === "file" ? "pay"
    : phase === "approve" || phase === "declined" ? "approve" : "fix";
  const order: [StepId, string][] = [["review", c.cutOff],
    ["fix", c.asOf], ["approve", c.approveBy], ["pay", c.payday]];
  const at = order.findIndex(([id]) => id === now);
  return order.map(([id, date], i) => ({ id, date,
    state: i < at ? "done" : i === at ? "now" : "next" }));
}
