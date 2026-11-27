import { fils } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import { askById, askTasks, chainFor, claimRouteText, stepsFor }
  from "../../src/asks/model";
import { auditFor } from "../../src/demo/audit-actions";
import { waitingCount } from "../../src/demo/approvals";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type Action, type DemoState, type Role }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { inboxTasks } from "../../src/home/inbox/model";
import { letterRows } from "../../src/people/papers/model";

const d = buildDemoData();
const as = (s: DemoState, role: Role): DemoState => ({ ...s, role });
const id = (role: Role): string => personFor(d, role);
const nameOf = (x: string): string => d.people.person(x)?.name.en ?? x;
const open = (s: DemoState, role: Role) =>
  inboxTasks(d, as(s, role)).filter((t) => !t.done);

/** The employee sends a claim; the chain is read with the amount. */
function claim(s0: DemoState, amount: bigint): DemoState {
  const s = as(s0, "employee");
  const me = id("employee");
  const ch = d.signing.chain("expense", me, stepsFor(d, s, "expense"),
    amount);
  return reduce(s, { type: "ask-new", draft: { templateId: "expense-claim",
    name: "Expense claim", body: "", letterhead: "plain", showsPay: false,
    type: "expense", employeeId: me, choices: {}, addressee: "",
    chain: ch.steps, workingDays: ch.workingDays, sentOn: d.signing.asOf,
    by: me, role: "employee", claim: { kind: "Travel", date: "2026-10-20",
      amount: fils(amount), note: "" } } });
}

function sign(s: DemoState, role: Role): DemoState {
  const a = s.catAsks[0]!;
  const p = askById(s, a.id)!.progress;
  return reduce(as(s, role), { type: "ask-mark", mark: { askId: a.id,
    order: p.current!.order, verdict: "signed", by: id(role),
    name: nameOf(id(role)), title: "", role, on: d.signing.asOf,
    comment: null } });
}

describe("expense claims read the who-signs table", () => {
  it("the limit is the existing expense rule, not a new number", () => {
    const row = d.signing.table.find((r) => r.type === "expense")!;
    expect(row.steps.map((x) => x.role)).toEqual(["line-manager", "hr",
      "gm"]);
    expect(row.steps[2]!.onlyAbove).toBe(fils(100000n));
  });

  it("the form says where it goes before sending", () => {
    const me = id("employee");
    const text = claimRouteText(chainFor(d, INITIAL, "expense", me));
    expect(text).toBe("Goes to Arjun Menon, then Fatima Al Ketbi (and " +
      "Khalid Al Nuaimi above AED 1,000.00)");
  });

  it("up to the limit: line manager, then HR; each gets a To do in turn",
    () => {
      let s = claim(INITIAL, 85_50n);
      const a = () => askById(s, s.catAsks[0]!.id)!;
      expect(a().chain.map((c) => c.name)).toEqual(["Arjun Menon",
        "Fatima Al Ketbi"]);
      expect(askTasks(d, as(s, "manager")).map((t) => t.title))
        .toEqual(["Sign off: Expense claim for Jose Reyes"]);
      expect(askTasks(d, as(s, "hr"))).toEqual([]);
      s = sign(s, "manager");
      expect(askTasks(d, as(s, "manager"))).toEqual([]);
      expect(askTasks(d, as(s, "hr")).map((t) => t.title))
        .toEqual(["Sign off: Expense claim for Jose Reyes"]);
      s = sign(s, "hr");
      expect(a().progress.state).toBe("ready");
      expect(a().statusText).toBe("Done: signed off");
    });

  it("above the limit the General manager signs last", () => {
    let s = claim(INITIAL, 1_500_00n);
    s = sign(sign(s, "manager"), "hr");
    const a = askById(s, s.catAsks[0]!.id)!;
    expect(a.chain.map((c) => c.name)).toEqual(["Arjun Menon",
      "Fatima Al Ketbi", "Khalid Al Nuaimi"]);
    expect(a.statusText).toBe("Waiting for Khalid Al Nuaimi");
    expect(askTasks(d, as(s, "gm"))).toHaveLength(1);
  });

  it("each step writes an audit entry, with no amount in it", () => {
    const s = claim(INITIAL, 1_500_00n);
    const e = auditFor({ type: "ask-new", draft: s.catAsks[0]! } as Action,
      INITIAL, d)!;
    expect(e.summary).toMatch(/expense claim.*Arjun Menon, then Fatima/);
    expect(e.summary).not.toMatch(/AED|\d{1,3},\d{3}|1500/);
    const m = auditFor({ type: "ask-mark", mark: { askId: s.catAsks[0]!.id,
      order: 1, verdict: "signed", by: id("manager"), name: "", title: "",
      role: "manager", on: d.signing.asOf, comment: null } },
    as(s, "manager"), d)!;
    expect(m.action).toBe("people.request-signed");
    expect(m.summary).not.toMatch(/AED|\d{1,3},\d{3}/);
  });

  it("a claim is not a letter, and never a decision on Home", () => {
    const s = claim(INITIAL, 85_50n);
    expect(letterRows(d, s).some((l) => l.askId !== null)).toBe(false);
  });

  it("headline counts stay: HR waiting 4, HR 13 open, GM 9 open", () => {
    expect(waitingCount(d, as(INITIAL, "hr"))).toBe(4);
    expect(open(INITIAL, "hr")).toHaveLength(13);
    expect(open(INITIAL, "gm")).toHaveLength(9);
    const s = claim(INITIAL, 85_50n);
    expect(waitingCount(d, as(s, "hr"))).toBe(4);
  });
});
