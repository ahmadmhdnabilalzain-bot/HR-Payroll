import type { NoteRow, TaskRow } from "../kernel/define";
import { bonusStatus, type BonusRun } from "../demo/bonus-state";
import type { Approval, DemoData } from "../demo/data/types";
import { hrefOf } from "../demo/route";
import type { Action, DemoState, Role, Verdict } from "../demo/state";
import { personFor } from "../demo/time-off";
import { createT, type MessageKey } from "../i18n/t";
import type { PayRequest, PayRequestKind } from "../pay/pay-state";

/**
 * Pay requests and bonus runs reach their checker (24ap): each is an
 * approval item (so it shows in the Home decisions and counts in
 * "waiting for a decision"), a To-do row and a bell note, all closed
 * by the one decision the pay pages already record (`decide` for a
 * request, `bonus-decide` for a bonus run). Only demo-made requests
 * make rows, so the untouched story's counts stay as they are.
 */
export const BONUS_AP = "bonus-ap:";
export const isPayApproval = (id: string): boolean =>
  id.startsWith("pay-ap-") || id.startsWith(BONUS_AP);

const KIND_KEY: Record<PayRequestKind, MessageKey> = {
  loan: "payfx.kindLoan", advance: "payfx.kindAdvance",
  correction: "payfx.kindCorrection", revision: "payfx.kindRevision",
  settlement: "payfx.kindSettlement",
};
const AREA: Record<PayRequestKind, string> = { loan: "loans",
  advance: "loans", correction: "corrections", revision: "revisions",
  settlement: "settlements" };

const words = (key: MessageKey) =>
  ({ en: createT("en")(key), ar: createT("ar")(key) });

/** Who decides a bonus run: the checker, never the person who sent it. */
function bonusChecker(d: DemoData, run: BonusRun): string {
  const r = d.runPeople();
  const maker = run.sent?.by ?? r.makerId;
  return maker === r.checkerId ? r.makerId : r.checkerId;
}

/** Every request and sent bonus run as an approval item. */
export function payApprovals(d: DemoData, s: DemoState): Approval[] {
  const reqs = s.payRequests.filter((r) => !r.withdrawn)
    .map((r: PayRequest): Approval => {
      const k = words(KIND_KEY[r.kind]);
      const who = d.employee(r.employeeId).name;
      return { id: r.approvalId, kind: "expense",
        employeeId: r.employeeId,
        title: { en: `${k.en}: ${who.en}`, ar: `${k.ar}: ${who.ar}` },
        requestedOn: r.requestedOn, amountFils: r.amount,
        makerId: r.makerId, checkerId: r.checkerId,
        subjectId: `${AREA[r.kind]}/${r.id}` };
    });
  const runs = s.bonusRuns.filter((r) => r.sent !== null)
    .map((r): Approval => {
      const k = words("payfx.kindBonus");
      return { id: `${BONUS_AP}${r.id}`, kind: "expense",
        employeeId: null,
        title: { en: `${k.en}: ${r.label}`, ar: `${k.ar}: ${r.label}` },
        requestedOn: r.sent!.on, amountFils: r.totals.net,
        makerId: r.sent!.by, checkerId: bonusChecker(d, r),
        subjectId: `bonus/${r.id}` };
    });
  return [...reqs, ...runs];
}

/** The decision recorded for a bonus run item. */
export function bonusVerdict(s: DemoState, id: string): Verdict | undefined {
  const run = s.bonusRuns.find((r) => `${BONUS_AP}${r.id}` === id);
  const v = run?.decision?.verdict;
  return v === undefined ? undefined : v === "signed" ? "approve"
    : "decline";
}

export function bonusDecideAction(d: DemoData, role: Role, id: string,
  decision: { verdict: "approve" } | { verdict: "decline"; reason: string }):
  Action {
  const stamp = { by: personFor(d, role), role, on: d.payCalendar().asOf };
  return { type: "bonus-decide", id: id.slice(BONUS_AP.length),
    decision: decision.verdict === "approve"
      ? { ...stamp, verdict: "signed" }
      : { ...stamp, verdict: "declined", reason: decision.reason } };
}

/** Where an item's record lives (approvalHref for these ids). */
export function payApprovalHref(subjectId: string | undefined): string {
  const [area, id] = (subjectId ?? "loans").split("/");
  return id === undefined ? hrefOf("pay-run", area ?? "loans")
    : hrefOf("pay-run", area ?? "loans", id);
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug",
  "Sep", "Oct", "Nov", "Dec"];
const short = (iso: string): string =>
  `${Number(iso.slice(8))} ${MONTHS[Number(iso.slice(5, 7)) - 1] ?? ""}`;

/** The waiting ones the viewer decides. */
function mine(d: DemoData, s: DemoState): Approval[] {
  const me = personFor(d, s.role);
  return payApprovals(d, s).filter((a) => a.checkerId === me &&
    a.makerId !== me && (a.id.startsWith(BONUS_AP)
    ? bonusVerdict(s, a.id) === undefined
    : s.decided[a.id] === undefined) &&
    (!a.id.startsWith(BONUS_AP) ||
      s.bonusRuns.some((r) => `${BONUS_AP}${r.id}` === a.id &&
        bonusStatus(r) === "waiting")));
}

export function payTasks(d: DemoData, s: DemoState): TaskRow[] {
  if (s.role !== "hr" && s.role !== "gm") return [];
  const t = createT("en");
  return mine(d, s).map((a): TaskRow => {
    const href = payApprovalHref(a.subjectId);
    const what = a.title.en.split(":")[0] ?? "";
    const name = a.employeeId === null ? a.title.en.split(": ")[1] ?? ""
      : d.employee(a.employeeId).name.en;
    return { id: `payfx:${a.id}`, assigneeId: personFor(d, s.role),
      title: t("payfx.taskSign", { what, name }),
      detail: t("payfx.taskSignDetail", { date: short(a.requestedOn) }),
      dueOn: null, dueText: "", urgency: "soon", priority: "normal",
      status: "open", completedOn: null,
      source: { kind: "checklist", id: a.id }, subjectEmployeeId: null,
      target: href, href };
  });
}

export function payNotes(d: DemoData, s: DemoState): NoteRow[] {
  if (s.role !== "hr" && s.role !== "gm") return [];
  const t = createT("en");
  return mine(d, s).map((a): NoteRow => {
    const href = payApprovalHref(a.subjectId);
    const what = a.title.en.split(":")[0] ?? "";
    const name = a.employeeId === null ? a.title.en.split(": ")[1] ?? ""
      : d.employee(a.employeeId).name.en;
    return { id: `payfx-note:${a.id}`, assigneeId: personFor(d, s.role),
      title: t("payfx.noteSign", { what, name }), body: "", read: false,
      level: "info", createdOn: { iso: a.requestedOn,
        display: short(a.requestedOn) }, agoText: "Today",
      source: { kind: "request", id: a.id }, target: href, href };
  });
}
