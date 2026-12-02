import { describe, expect, it } from "vitest";
import { askRows, askTasks } from "../../src/asks/model";
import { auditFor } from "../../src/demo/audit-actions";
import type { AskDraft, AskVerdict } from "../../src/demo/asks-state";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type Action, type DemoState, type Role }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import {
  customRoute,
  customRouteText,
  wfWaiting,
} from "../../src/workflow/asks-hook";
import { workflowNotes } from "../../src/workflow/notes";
import type { StepDef } from "../../src/workflow/types";

/**
 * The custom route gating a request end to end (LEDGER 24cv, gap 18):
 * HR builds a route for expense claims and switches it on; a claim is
 * sent; the line manager signs off; HR (a step that applies only from
 * AED 1,000.00) must sign off too; only then is the claim done. The
 * General Manager's step (from AED 5,000.00) is skipped with its
 * reason recorded. Every build, edit, switch and step writes an audit
 * line. With no route switched on, the fixed chain is untouched.
 */
const d = buildDemoSource().at({});
const ON = d.signing.asOf;
const emp = personFor(d, "employee");
const mgr = personFor(d, "manager");
const hr = personFor(d, "hr");
const gm = personFor(d, "gm");
const as = (role: Role, s: DemoState = INITIAL): DemoState =>
  ({ ...s, role, meId: null, seatGrants: [] });
const go = (s: DemoState, a: Action): DemoState => reduce(s, a);

const STEPS: StepDef[] = [
  { id: "s1", who: { kind: "role", id: "line-manager" }, condition: null,
    together: false, escalate: null, notify: [{ kind: "role", id: "gm" }] },
  { id: "s2", who: { kind: "role", id: "hr" }, together: false,
    condition: { kind: "amount", op: ">=", fils: 100_000 },
    escalate: { days: 2, to: { kind: "role", id: "gm" } }, notify: [] },
  { id: "s3", who: { kind: "role", id: "gm" }, together: false,
    condition: { kind: "amount", op: ">=", fils: 500_000 }, escalate: null,
    notify: [] },
];

function built(steps = STEPS): DemoState {
  let s = as("hr");
  s = go(s, { type: "wf-save", requestType: "expense", steps, by: hr, on: ON });
  return go(s, { type: "wf-switch", requestType: "expense", on: true,
    by: hr, day: ON });
}

function send(s: DemoState, amount: bigint): DemoState {
  const c = customRoute(d, s, "expense", emp, amount);
  if (c === null) throw new Error("no custom route");
  const draft: AskDraft = { templateId: "expense-claim",
    name: "Expense claim", body: "", letterhead: "plain", showsPay: false,
    type: "expense", employeeId: emp, choices: {}, addressee: "",
    chain: c.chain, workingDays: c.workingDays, sentOn: ON, by: emp,
    role: "employee", wf: c.route,
    claim: { kind: "Travel", date: ON, amount: amount as never,
      note: "" } };
  return go(as("employee", s), { type: "ask-new", draft });
}

const mark = (s: DemoState, who: string, order: number,
  verdict: AskVerdict = "signed"): Action => ({ type: "ask-mark",
  mark: { askId: s.catAsks[0]!.id, order, verdict, by: who, name: who,
    title: "", role: "hr", on: ON, comment: null } });

describe("the custom route gates a claim end to end", () => {
  it("manager, then HR (amount rule), then done; GM skipped", () => {
    let s = send(built(), 200_000n);
    let row = askRows(s)[0]!;
    expect(row.chain.map((c) => c.personId)).toEqual([mgr, hr]);
    expect(row.progress.state).toBe("waiting");
    expect(row.progress.waitingOn.map((c) => c.personId)).toEqual([mgr]);
    expect(askTasks(d, as("manager", s)).map((t) => t.title))
      .toEqual(["Sign off: Expense claim for " +
        d.people.person(emp)!.name.en]);
    expect(askTasks(d, as("hr", s))).toEqual([]);
    const gmStep = row.wf!.steps[2]!;
    expect(gmStep.skipped).toEqual({ code: "amount-below",
      limit: 500_000, amount: 200_000 });

    s = go(s, mark(s, mgr, 1));
    row = askRows(s)[0]!;
    expect(row.progress.state).toBe("waiting");
    expect(row.progress.waitingOn.map((c) => c.personId)).toEqual([hr]);
    expect(askTasks(d, as("hr", s))).toHaveLength(1);
    // The General Manager is on step 1's list of people told.
    expect(workflowNotes(d, as("gm", s)).map((n) => n.id))
      .toEqual([`wf-told:${s.askMarks[0]!.seq}`]);

    s = go(s, mark(s, hr, 2));
    row = askRows(s)[0]!;
    expect(row.progress.state).toBe("ready");
    expect(row.statusText).toBe("Done: signed off");
  });

  it("a small amount needs only the manager", () => {
    const s = send(built(), 50_000n);
    const row = askRows(s)[0]!;
    expect(row.wf!.steps.map((x) => x.skipped?.code ?? null))
      .toEqual([null, "amount-below", "amount-below"]);
    const after = go(s, mark(s, mgr, 1));
    expect(askRows(after)[0]!.progress.state).toBe("ready");
  });

  it("a parallel group needs every step before it is done", () => {
    const par = STEPS.map((x, i) => i === 2 ? { ...x, together: true,
      condition: null } : x);
    let s = send(built(par), 200_000n);
    s = go(s, mark(s, mgr, 1));
    expect(askRows(s)[0]!.progress.waitingOn.map((c) => c.personId))
      .toEqual([hr, gm]);
    expect(askRows(s)[0]!.statusText).toMatch(/ and /);
    s = go(s, mark(s, gm, 3));
    expect(askRows(s)[0]!.progress.waitingOn.map((c) => c.personId))
      .toEqual([hr]);
    s = go(s, mark(s, hr, 2));
    expect(askRows(s)[0]!.progress.state).toBe("ready");
  });

  it("a declined step closes the request", () => {
    let s = send(built(), 200_000n);
    s = go(s, { type: "ask-mark", mark: { askId: s.catAsks[0]!.id,
      order: 1, verdict: "declined", by: mgr, name: mgr, title: "",
      role: "hr", on: ON, comment: "Over budget for the quarter." } });
    expect(askRows(s)[0]!.progress.state).toBe("declined");
  });

  it("escalates a waiting step after its days, to the person named", () => {
    let s = send(built(), 200_000n);
    s = go(s, mark(s, mgr, 1));
    const a = askRows(s)[0]!;
    const signed = a.progress.signed;
    expect(wfWaiting(a, signed, s.askMarks, ON).map((c) => c.personId))
      .toEqual([hr]);
    const later = wfWaiting(a, signed, s.askMarks, "2026-10-29");
    expect(later.map((c) => [c.personId, c.order])).toEqual([[hr, 2],
      [gm, 2]]);
  });
});

describe("audit lines", () => {
  it("for every build, edit, switch and step action", () => {
    let s = as("hr");
    const lines: string[] = [];
    const step = (a: Action): void => {
      const e = auditFor(a, s, d);
      lines.push(`${e?.action}: ${e?.summary}`);
      s = reduce(s, a);
    };
    step({ type: "wf-save", requestType: "expense", steps: STEPS, by: hr,
      on: ON });
    step({ type: "wf-save", requestType: "expense", steps: STEPS, by: hr,
      on: ON });
    step({ type: "wf-switch", requestType: "expense", on: true, by: hr,
      day: ON });
    const sent = send(s, 200_000n);
    const draft = sent.catAsks[0]!;
    step({ type: "ask-new", draft });
    step(mark(s, mgr, 1));
    step({ type: "wf-switch", requestType: "expense", on: false, by: hr,
      day: ON });
    expect(lines[0]).toMatch(/^setup\.workflow-built: .*version 1, 3 steps/);
    expect(lines[1]).toMatch(/^setup\.workflow-edited: .*version 2/);
    expect(lines[2]).toMatch(/^setup\.workflow-on: .*custom route/);
    expect(lines[3]).toMatch(/Custom route, version 2; step 3 skipped: the/);
    expect(lines[4]).toMatch(/signed off step 1 .*\(custom route, version 2\)/);
    expect(lines[5]).toMatch(/^setup\.workflow-off: .*fixed chain/);
    expect(lines.join("\n")).not.toMatch(/AED|\d,\d{3}\.|approv/i);
    expect(s.wfLog.map((x) => x.kind)).toEqual(["build", "edit",
      "switch-on", "switch-off"]);
  });
});

describe("the fixed chain stays the default", () => {
  it("nothing is built at the start, so nothing is custom", () => {
    expect(INITIAL.wfChains).toEqual({});
    expect(customRoute(d, INITIAL, "expense", emp, 200_000n)).toBeNull();
    expect(customRouteText(d, INITIAL, "expense", emp)).toBeNull();
  });

  it("a built route that is off changes nothing", () => {
    let s = built();
    s = go(s, { type: "wf-switch", requestType: "expense", on: false,
      by: hr, day: ON });
    expect(customRoute(d, s, "expense", emp, 200_000n)).toBeNull();
  });

  it("a type that is not wired never follows a route", () => {
    let s = as("hr");
    s = go(s, { type: "wf-save", requestType: "leave", steps: STEPS,
      by: hr, on: ON });
    s = go(s, { type: "wf-switch", requestType: "leave", on: true, by: hr,
      day: ON });
    expect(customRoute(d, s, "leave", emp, null)).toBeNull();
  });

  it("cannot switch on a route with no steps", () => {
    let s = go(as("hr"), { type: "wf-save", requestType: "expense",
      steps: [], by: hr, on: ON });
    s = go(s, { type: "wf-switch", requestType: "expense", on: true,
      by: hr, day: ON });
    expect(s.wfChains["expense"]!.on).toBe(false);
  });

  it("the form says the custom route only when it is on", () => {
    expect(customRouteText(d, built(), "expense", emp)).toMatch(
      /^Goes to .* \(and .* when the amount is at least AED 1,000\.00/);
  });
});
