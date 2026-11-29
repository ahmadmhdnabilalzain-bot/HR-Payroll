import { describe, expect, it } from "vitest";
import { annualNow, requestRows } from "../../src/demo/time-off";
import { checkDraft, parseLeave } from "../../src/desk/paste/model";
import { problemOf, yearsBetween } from "../../src/timeoff/draft";
import { typesFor } from "../../src/timeoff/eligibility";
import { d, start } from "../helpers/desk";

const today = d.people.asOf;

describe("paste-to-draft reads leave words", () => {
  it("reads a range sharing one month, in either order", () => {
    for (const x of ["Annual leave 3 to 7 December", "annual 3-7 Dec",
      "Dec 3 to 7, please", "from 3rd until 7th of December",
      "3 Dec - 7 Dec", "2026-12-03 to 2026-12-07"]) {
      const p = parseLeave(x, today);
      expect([p.start, p.end], x).toEqual(["2026-12-03", "2026-12-07"]);
    }
  });
  it("reads one day, tomorrow and next week", () => {
    expect(parseLeave("off on 9 Nov", today)).toMatchObject({
      start: "2026-11-09", end: "2026-11-09" });
    expect(parseLeave("sick tomorrow", today)).toMatchObject({
      type: "lt-sick", start: "2026-10-28", end: "2026-10-28",
      reasonKey: "reason.medical" });
    expect(parseLeave("holiday next week", today)).toMatchObject({
      start: "2026-11-02", end: "2026-11-06" });
  });
  it("names the type from a word, and says when it assumed one", () => {
    expect(parseLeave("unpaid leave 3 Dec", today))
      .toMatchObject({ type: "lt-unpaid", typeAssumed: false });
    expect(parseLeave("study leave for my exam 3 Dec", today).type)
      .toBe("lt-study");
    expect(parseLeave("I need 3 Dec off", today))
      .toMatchObject({ type: "lt-annual", typeAssumed: true });
  });
  it("finds no dates in words that have none, and an impossible day",
    () => {
      expect(parseLeave("some time off soon", today))
        .toMatchObject({ start: null, end: null });
      expect(parseLeave("31 Feb", today).start).toBeNull();
    });
});

/** The leave request form's own check, written out as the form does. */
function sheet(me: string, p: { type: Parameters<typeof problemOf>[0];
  start: string; end: string }): string | null {
  const s = start("employee");
  const person = d.people.person(me) ?? null;
  const kind = typesFor(d.people.leaveTypes(), person).open
    .find((x) => x.id === p.type)!;
  const count = p.end >= p.start ? d.people.countDays(p.start, p.end)
    : { halves: 0, weekendDays: 0, holidayDays: 0 };
  const taken = requestRows(d, s).filter((r) => r.employeeId === me &&
    (r.state === "booked" || r.state === "waiting"));
  return problemOf(p.type, p.start, p.end, count, annualNow(d, s, me),
    taken, { rule: kind.rule, proofAdded: false, serviceYears:
      yearsBetween(person?.joinedOn ?? today, today) });
}

describe("the page's verdict is the form's own check", () => {
  const drafts = [
    { type: "lt-annual" as const, start: "2026-12-07", end: "2026-12-09" },
    { type: "lt-annual" as const, start: "2026-12-09", end: "2026-12-07" },
    { type: "lt-annual" as const, start: "2027-01-05", end: "2027-01-06" },
    { type: "lt-annual" as const, start: "2026-12-05", end: "2026-12-06" },
    { type: "lt-annual" as const, start: "2026-11-16", end: "2026-11-18" },
    { type: "lt-annual" as const, start: "2026-11-01", end: "2026-12-30" },
    { type: "lt-sick" as const, start: "2026-11-02", end: "2026-11-09" },
    { type: "lt-bereavement" as const, start: "2026-11-02",
      end: "2026-11-04" },
    { type: "lt-unpaid" as const, start: "2026-11-02", end: "2026-11-03" },
  ];
  for (const me of ["emp-017", "emp-018", "emp-009"]) {
    for (const x of drafts) {
      it(`${me}: ${x.type} ${x.start} to ${x.end}`, () => {
        if (typesFor(d.people.leaveTypes(), d.people.person(me) ?? null)
          .open.every((k) => k.id !== x.type)) return;
        const v = checkDraft(d, start("employee"), me, x);
        expect(v.why === "needsProof" ? "errProof" : v.why)
          .toBe(sheet(me, x));
      });
    }
  }
  it("a type that needs a file cannot be sent from here", () => {
    const v = checkDraft(d, start("employee"), "emp-017",
      { type: "lt-sick", start: "2026-11-02", end: "2026-11-09" });
    expect(v.why).toBe("needsProof");
  });
  it("a type closed to the person is refused with no sheet check", () => {
    const man = d.people.people().find((p) => p.gender === "male")!;
    const v = checkDraft(d, start("employee"), man.id,
      { type: "lt-maternity", start: "2026-11-02", end: "2026-11-09" });
    expect(v.why).toBe("notForYou");
  });
  it("missing dates are named, not guessed", () => {
    expect(checkDraft(d, start("employee"), "emp-017",
      { type: "lt-annual", start: null, end: null }).why).toBe("noDates");
  });
  it("a passing draft goes to the person's own approver", () => {
    const v = checkDraft(d, start("employee"), "emp-017",
      { type: "lt-annual", start: "2026-12-07", end: "2026-12-09" });
    expect(v.why).toBeNull();
    expect(v.approverId).toBe(d.people.approverOf("emp-017"));
    expect(v.halves).toBe(6);
  });
});
