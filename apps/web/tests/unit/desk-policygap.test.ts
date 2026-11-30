import { describe, expect, it } from "vitest";
import { addMonthsIso, IDEA, mayOpen, picture, stateOf, workingDaysAfter }
  from "../../src/desk/policygap/model";
import { gapDoc } from "../../src/desk/policygap/doc";
import page from "../../src/desk/policygap/page";
import { linesOf, itemLine } from "../../src/desk/policygap/parts";
import { POLICY_PHRASES, SAMPLE_ASKED } from "../../src/desk/policygap/seed";
import { AR, EN, sayIn } from "../../src/desk/policygap/words";
import { viewerOf } from "../../src/desk/ctx";
import { reduce } from "../../src/demo/state";
import { resolveItem } from "../../src/item/resolve";
import { csvOfSheets, sheetsFor } from "../../src/lib/exportData";
import { ctx, d, log, start, t } from "../helpers/desk";

const say = sayIn("en");
const gap = (id: string, s = start("hr")) =>
  picture(ctx(s), s).gaps.find((g) => g.id === id)!;

describe("policy against practice", () => {
  it("builds nine comparisons and names three it could not build", () => {
    const p = picture(ctx(start()), start());
    expect(p.gaps.map((g) => g.id)).toEqual(["notice", "probation-cap",
      "probation-end", "leave-ahead", "sick-proof", "adv-notice",
      "adv-months", "loan-months", "chain"]);
  });
  it("reads each written number from the company's policy library", () => {
    for (const [id, phrase] of POLICY_PHRASES) {
      const text = JSON.stringify(d.policies.byId(id)?.sections);
      expect(text, phrase).toContain(phrase);
    }
  });
  it("adds months to a date, clamping the day", () => {
    expect(addMonthsIso("2025-10-08", 6)).toBe("2026-04-08");
    expect(addMonthsIso("2025-08-31", 6)).toBe("2026-02-28");
    expect(addMonthsIso("2025-12-05", 1)).toBe("2026-01-05");
  });
  it("counts working days after a date (weekend is Saturday, Sunday)",
    () => {
      expect(workingDaysAfter("2026-10-23", "2026-10-26")).toBe(1);
      expect(workingDaysAfter("2026-10-26", "2026-10-26")).toBe(0);
    });
  it("probation: all eleven periods end within six months", () => {
    const g = gap("probation-cap");
    expect(g.n).toBe(11);
    expect(g.differences).toBe(0);
    expect(g.items[0]!.vars["capDays"]).toBeGreaterThanOrEqual(
      Number(g.items[0]!.vars["days"]));
  });
  it("notice: the one leaver has no contract days on file, not compared",
    () => {
      const g = gap("notice");
      expect(g.n).toBe(0);
      expect(g.skipped).toBe(1);
      expect(g.policyKey).toBe("notice.policyNone");
      expect(stateOf(g)).toBe("none");
    });
  it("leave ahead: two of six sample requests were asked too late", () => {
    const g = gap("leave-ahead");
    expect(Object.keys(SAMPLE_ASKED).length).toBe(6);
    expect(g.n).toBe(6);
    expect(g.differences).toBe(2);
    const late = g.items.filter((x) => x.differs).map((x) => x.ref).sort();
    expect(late).toEqual(["lr-003", "lr-124"]);
    const x = g.items.find((i) => i.ref === "lr-003")!;
    expect(x.vars).toMatchObject({ ahead: 5, need: 7, delta: "−2" });
    expect(g.review).toBe("to-review");
  });
  it("a review or a booked task settles it until the count grows", () => {
    let s = log(start("hr"), { idea: IDEA, kind: "gap-reviewed",
      ref: "leave-ahead", data: { n: 2 } });
    expect(gap("leave-ahead", s).review).toBe("reviewed");
    s = log(start("hr"), { idea: IDEA, kind: "gap-task",
      ref: "leave-ahead", data: { n: 2 } });
    expect(gap("leave-ahead", s).review).toBe("task");
    s = log(start("hr"), { idea: IDEA, kind: "gap-reviewed",
      ref: "leave-ahead", data: { n: 1 } });
    expect(gap("leave-ahead", s).review).toBe("to-review");
    expect(picture(ctx(s), s).toReview).toBe(1);
  });
  it("an advance sent under an older setting shows as a difference", () => {
    let s = reduce(start("employee"), { type: "la-send", by: "emp-006",
      on: "2026-10-27", basic: 1_000_000, openLoan: false, nextRun: "2026-11",
      input: { employeeId: "emp-006", from: "2026-12-21", to: "2026-12-31",
        amount: 100_000, months: 3, reason: "" } } as never);
    expect(s.leaveAdv.items.length).toBe(1);
    expect(gap("adv-notice", s).differences).toBe(0);
    s = reduce({ ...s, role: "gm" }, { type: "la-policy", by: "emp-001",
      on: "2026-10-27", policy: { ...s.leaveAdv.policy, minNoticeDays: 60,
        maxRecoveryMonths: 2, chain: "hr-gm" } } as never);
    const a = gap("adv-notice", s);
    expect(a.n).toBe(1);
    expect(a.differences).toBe(1);
    expect(a.items[0]!.vars).toMatchObject({ lead: 55, need: 60,
      delta: "\u22125" });
    expect(gap("adv-months", s).items[0]!.vars).toMatchObject({
      months: 3, max: 2, delta: "+1" });
    const c = gap("chain", s);
    expect(c.differences).toBe(1);
    expect(c.items[0]!.vars).toMatchObject({ then: 3, now: 2, signed: 0 });
    expect(gap("loan-months", s).vars["max"]).toBe(12);
  });
  it("is closed to IT, managers, employees and read-only seats", () => {
    expect(mayOpen(viewerOf(d, start("hr")))).toBe(true);
    expect(mayOpen(viewerOf(d, start("gm")))).toBe(true);
    for (const r of ["it", "manager", "employee"] as const) {
      expect(mayOpen(viewerOf(d, start(r))), r).toBe(false);
    }
    expect(mayOpen(viewerOf(d, { ...start("hr"), readOnly: true })))
      .toBe(false);
    const open = (role: "hr" | "gm" | "it"): string => resolveItem(
      { d, s: start(role), time: t }, "desk", "policy-gap.leave-ahead")
      .status;
    expect(open("hr")).toBe("ok");
    expect(open("it")).not.toBe("ok");
  });
  it("audit verbs carry no name, number or amount", () => {
    for (const v of Object.values(page.verbs)) {
      expect(v).not.toMatch(/emp-|@|AED|\d/);
    }
  });
  it("shows no name, no pay and no compliance wording", () => {
    const p = picture(ctx(start()), start());
    const text = p.gaps.map((g) => JSON.stringify(linesOf(say, g)) +
      g.items.map((i) => itemLine(say, "en", i)).join(" ")).join(" ");
    expect(text).not.toMatch(/Whitfield|AED|complian|certif|illegal/i);
    expect(JSON.stringify([EN, AR]))
      .not.toMatch(/approved|complian|certif|violat|breach/i);
    const csv = csvOfSheets(sheetsFor(gapDoc(p, d.people.asOf), undefined));
    expect(csv).toContain("Policy against practice");
    expect(csv).toContain("To review");
  });
  it("words: Arabic has every English key, same placeholders", () => {
    const ph = (x: string) => (x.match(/\{\w+\}/g) ?? []).sort().join();
    for (const k of Object.keys(EN)) {
      expect(AR[k], k).toBeDefined();
      expect(ph(AR[k]!), k).toBe(ph(EN[k]!));
    }
    expect(Object.keys(AR).length).toBe(Object.keys(EN).length);
  });
});
