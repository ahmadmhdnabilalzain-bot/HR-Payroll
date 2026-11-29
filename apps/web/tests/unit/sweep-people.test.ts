import { fils } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type DemoState, type Role }
  from "../../src/demo/state";
import { askRows, stepsFor } from "../../src/asks/model";
import { ALL_AREAS } from "../../src/nav/areas";

const d = buildDemoData();
const me = d.people.personas().employeeId;
const sendClaim = (s: DemoState, amount: bigint): DemoState => {
  const ch = d.signing.chain("expense", me, stepsFor(d, s, "expense"),
    amount);
  return reduce({ ...s, role: "employee" }, { type: "ask-new", draft: {
    templateId: "expense-claim", name: "Expense claim", body: "",
    letterhead: "plain", showsPay: false, type: "expense", employeeId: me,
    choices: {}, addressee: "", chain: ch.steps, workingDays:
      ch.workingDays, sentOn: d.signing.asOf, by: me, role: "employee",
    claim: { kind: "Travel", date: "2026-10-20", amount: fils(amount),
      note: "" } } });
};
const badge = (s: DemoState, role: Role = "employee"): number | null =>
  ALL_AREAS.find((a) => a.id === "me.expenses")!.count?.({ data: d,
    state: { ...s, role } } as never) ?? null;

describe("WP18 store", () => {
  it("the My expenses badge counts the viewer's own claims waiting", () => {
    expect(badge(INITIAL)).toBe(0);
    const a = sendClaim(INITIAL, 85_50n);
    expect(badge(a)).toBe(1);
    const sent = a.catAsks[0]!;
    const b = reduce(a, { type: "ask-mark", mark: { askId: sent.id,
      order: 1, verdict: "withdrawn", by: me, name: "x", title: "",
      role: "employee", on: d.signing.asOf, comment: null } });
    expect(badge(b)).toBe(0);
  });

  it("the badge is the same rows the My expenses page calls waiting", () => {
    const s = sendClaim(sendClaim(INITIAL, 85_50n), 20_00n);
    expect(badge(s)).toBe(askRows(s).filter((x) => x.type === "expense" &&
      x.employeeId === me && x.progress.state === "waiting").length);
    expect(badge(s, "manager")).toBe(0);
  });

  it("a cover request carries its own approval id", () => {
    const s = reduce(INITIAL, { type: "more-cover", draft: { approverId:
      "emp-016", coverId: "emp-004", from: "2026-11-02", to: "2026-11-06",
    makerId: "emp-016", checkerId: "emp-028",
    requestedOn: "2026-10-27" } });
    expect(s.covers[0]!.approvalId).toMatch(/^more-ap-/);
  });
});

describe("WP18 registry", () => {
  it("the six rows are live, with the roles the screens guard", () => {
    const by = (id: string) => ALL_AREAS.find((a) => a.id === id)!;
    expect(by("people.new-employee").roles).toEqual(["hr", "gm"]);
    expect(by("me.team-reviews").roles).toEqual(["manager"]);
    for (const id of ["people.new-employee", "setup.cover", "me.expenses",
      "time.my-card", "me.kpis", "me.team-reviews", "requests.cover"]) {
      expect([id, by(id).status]).toEqual([id, "live"]);
    }
  });

  it("the new-employee list holds the accepted offer, no one else", () => {
    expect(d.more.starts().map((x) => x.name)).toEqual(["Faisal Chaudhry"]);
    expect(d.employees().some((e) => e.name.en === "Faisal Chaudhry"))
      .toBe(false);
  });
});
