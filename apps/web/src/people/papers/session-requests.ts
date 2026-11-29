import type { DemoData } from "../../demo/data/types";
import { hrefOf } from "../../demo/route";
import type { DemoState } from "../../demo/state";
import type { ReqMade } from "../../demo/requests-state";

/**
 * Staff requests made in the demo through the requests screens (a
 * question, an air ticket, a change of details), read as rows of the
 * HR queue. Only what the demo itself made: the seeded help desk,
 * travel and change rows stay on their own pages, so the queue's count
 * at the start does not move. Each row opens its own page (the help
 * desk, travel or profile changes), where HR works it; the queue only
 * counts and lists it. Reads the store alone, so papers/model.ts can
 * use it without importing the requests model (which imports papers).
 */
export type SessionStatus = "open" | "in-progress" | "done" | "declined";

export interface SessionRequest {
  id: string;
  kind: "profile-change" | "air-ticket" | "other";
  title: string;
  employeeId: string;
  raisedOn: string;
  status: SessionStatus;
  /** The page that works it. */
  href: string;
  /** Who raised it and in which role (for the history line). */
  by: string;
}

const PLACE: Record<string, string> = { profile: "changes",
  travel: "travel", ticket: "helpdesk" };

function statusOf(m: ReqMade, s: DemoState): SessionStatus {
  const step = s.reqSteps[m.id];
  if (m.kind === "ticket") {
    if (step?.status === "solved") return "done";
    const last = s.reqReplies.filter((r) => r.ticketId === m.id).at(-1);
    return last?.from === "hr" ? "in-progress" : "open";
  }
  if (step === undefined) return "open";
  if (step.status === "declined") return "declined";
  if (m.kind === "profile") return step.status === "done" ? "done"
    : "in-progress";
  return step.status === "booked" ? "in-progress" : "done";
}

const titleOf = (d: DemoData, m: ReqMade): string => {
  if (m.kind === "ticket") return m.values["subject"] ?? "Question to HR";
  if (m.kind === "travel") return "Annual home-leave ticket";
  const f = d.requests.changeFields.find((x) =>
    x.id === m.values["field"]);
  return `Change: ${f?.label ?? "Other"}`;
};

/** The demo's own requests of these three kinds, newest first. */
export function sessionRequests(d: DemoData, s: DemoState)
  : SessionRequest[] {
  return s.reqMade.filter((m) => PLACE[m.kind] !== undefined)
    .map((m): SessionRequest => ({ id: m.id,
      kind: m.kind === "profile" ? "profile-change"
        : m.kind === "travel" ? "air-ticket" : "other",
      title: titleOf(d, m), employeeId: m.employeeId, raisedOn: m.raisedOn,
      status: statusOf(m, s),
      href: hrefOf("people", "requests", PLACE[m.kind] ?? "", m.id),
      by: m.by }));
}
