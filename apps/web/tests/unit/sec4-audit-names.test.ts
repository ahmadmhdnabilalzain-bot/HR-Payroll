import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import type { AuditAddition } from "../../src/demo/audit-state";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type Action, type DemoState }
  from "../../src/demo/state";
import type { Poll } from "../../src/engage/polls/types";

/**
 * The audit trail is read by IT, and IT must not see improvement plans,
 * feedback or who voted in an anonymous poll. So no line of those names
 * an employee, a giver or a recipient. Each line is made from the state
 * the provider passes (the state before the action), except feedback,
 * whose lines check the record the action just made (the state after).
 */

const d = buildDemoData();
const P = d.people.personas();
const asOf = d.people.asOf;
const ids = d.employees().map((e) => e.id);
const nameOf = (id: string): string => d.employee(id).name.en;

function lineOf(a: Action, s: DemoState): AuditAddition {
  const e = auditFor(a, s, d);
  if (e === null) throw new Error(`no audit line for ${a.type}`);
  return e;
}

function text(e: AuditAddition): string {
  return `${e.summary} ${e.subject.label}`;
}

describe("the improvement plan lines name no employee", () => {
  it("every plan action writes a line with no employee name", () => {
    const employee = P.employeeId;
    const hr = P.hrId;
    const name = nameOf(employee);
    expect(name).not.toBe(nameOf(hr));
    const s0: DemoState = { ...INITIAL, role: "hr" };
    const open: Action = { type: "pip-open", employeeId: employee,
      managerId: P.managerId,
      reason: "Missed the sales target for two quarters.",
      startOn: "2026-10-01", support: [], by: hr, role: "hr", at: asOf };
    const s1 = reduce(s0, open);
    const plan = s1.perfPlans[0];
    if (plan === undefined) throw new Error("the plan was not opened");
    const hrWho = { by: hr, role: "hr" as const, at: asOf };
    const steps: Action[] = [
      open,
      { type: "pip-goal-add", planId: plan.id, title: "Close the gap",
        measure: "Quarterly quota", due: "2026-12-31", ...hrWho },
      { type: "pip-review-save", planId: plan.id, reviewId: 1,
        heldOn: asOf, note: "On track", ...hrWho },
      { type: "pip-ack", planId: plan.id, by: employee,
        role: "employee", at: asOf },
      { type: "pip-reply", planId: plan.id, text: "I accept the plan",
        by: employee, role: "employee", at: asOf },
      { type: "pip-signoff", planId: plan.id, step: "manager",
        by: P.managerId, role: "manager", at: asOf },
      { type: "pip-close", planId: plan.id, outcome: "met", note: "Done",
        ...hrWho },
    ];
    const seen: string[] = [];
    for (const step of steps) {
      const e = lineOf(step, step.type === "pip-open" ? s0 : s1);
      seen.push(step.type);
      expect(text(e), step.type).not.toContain(name);
      expect(e.subject.label, step.type).toBe("An improvement plan");
    }
    expect(seen).toEqual(["pip-open", "pip-goal-add", "pip-review-save",
      "pip-ack", "pip-reply", "pip-signoff", "pip-close"]);
    const own = lineOf(steps[3]!, s1);
    expect(own.summary).toBe("The employee acknowledged an improvement plan.");
  });
});

describe("the poll vote line", () => {
  const voter = P.employeeId;
  const voterName = nameOf(voter);
  const vote: Action = { type: "poll-vote", pollId: "pl-sum", by: voter,
    choice: ["Yes"], today: asOf };

  function pollState(anonymous: boolean): DemoState {
    const poll: Poll = { id: "pl-sum",
      question: "Shall we hold a summer fete?", options: ["Yes", "No"],
      kind: "single", audience: { kind: "company" }, anonymous,
      minGroup: 5, opensOn: "2026-11-01", closesOn: "2026-12-31",
      closedNow: false, status: "published", shareWith: "author",
      createdBy: P.hrId };
    return reduce({ ...INITIAL, role: "hr" },
      { type: "poll-save", op: "publish", def: poll, today: asOf });
  }

  /** The voter is the one acting, so the line would name them. */
  function asVoter(s: DemoState): DemoState {
    return { ...s, role: "employee", meId: voter };
  }

  it("an anonymous poll vote says someone voted and names no voter", () => {
    const e = lineOf(vote, asVoter(pollState(true)));
    expect(e.summary).toBe("Someone voted in a poll.");
    expect(JSON.stringify(e)).not.toContain(voterName);
  });

  it("a named poll vote still names the voter", () => {
    const e = lineOf(vote, asVoter(pollState(false)));
    expect(e.summary).toBe(`${voterName} voted in a poll.`);
  });
});

describe("the feedback lines name neither giver nor recipient", () => {
  const giver = ids[0]!;
  const recipient = ids[1]!;
  const third = ids[2]!;
  const base: DemoState = { ...INITIAL, role: "employee", meId: giver };
  const names = [giver, recipient, third].map(nameOf);

  function noNames(e: AuditAddition, what: string): void {
    for (const n of names) {
      expect(JSON.stringify(e), what).not.toContain(n);
    }
    expect(e.subject.personId, what).toBeNull();
  }

  /** The line the dispatcher writes for a real action: read from the
   * state BEFORE it, and only once the reducer changed that state. */
  function written(a: Action, before: DemoState): AuditAddition {
    expect(reduce(before, a), a.type).not.toBe(before);
    return lineOf(a, before);
  }

  it("a praise line from a giver to a recipient names neither", () => {
    const give: Action = { type: "fb-give", to: recipient,
      kind: "praise", text: "Thorough with the month-end checks",
      valueIds: [], goalId: null, visibility: "private", by: giver,
      at: asOf };
    const e = written(give, base);
    expect(e.summary).toBe("A colleague gave praise to a colleague.");
    noNames(e, "fb-give");
  });

  it("a request and a reply name nobody", () => {
    const ask: Action = { type: "fb-request", askedIds: [recipient, third],
      question: "What should I keep doing?", by: giver, at: asOf };
    const q = written(ask, base);
    expect(q.summary).toBe("A colleague asked 2 colleague(s) for feedback.");
    noNames(q, "fb-request");

    const ask1: Action = { type: "fb-request", askedIds: [recipient],
      question: "What should I keep doing?", by: giver, at: asOf };
    const s1 = reduce(base, ask1);
    const reply: Action = { type: "fb-reply",
      requestId: s1.perfRequests[0]!.id, kind: "suggestion",
      text: "Share the plan earlier", valueIds: [], goalId: null,
      visibility: "manager", by: recipient, at: asOf };
    const r = written(reply, s1);
    expect(r.summary).toBe(
      "A colleague replied to a feedback request from a colleague.");
    noNames(r, "fb-reply");
  });

  it("a concern about a person names nobody", () => {
    const file: Action = { type: "fb-concern",
      about: { kind: "person", personId: recipient },
      text: "Comments feel personal", by: giver, at: asOf };
    const e = written(file, base);
    expect(e.summary).toBe("A colleague reported a concern about feedback.");
    noNames(e, "fb-concern");
  });

  it("closing a concern writes one line that names nobody", () => {
    const file: Action = { type: "fb-concern",
      about: { kind: "person", personId: recipient },
      text: "Comments feel personal", by: giver, at: asOf };
    const s1 = reduce(base, file);
    const close: Action = { type: "fb-concern-close",
      id: s1.perfConcerns[0]!.id, note: "Discussed with both",
      by: ids[3]!, role: "hr", at: asOf };
    const hr: DemoState = { ...s1, role: "hr", meId: ids[3]! };
    const e = written(close, hr);
    expect(e.action).toBe("feedback.concern-closed");
    noNames(e, "fb-concern-close");
  });
});
