import { describe, expect, it } from "vitest";
import { canEditPlan, canSeePlan, canSign, isDay, locked, nextAction,
  planOf, refusal, replay, stageOf, undoRefusal, type DevEvent, type Payload,
  type Stamp, type Who } from "../../src/talentx/devplan/model";
import { SEED } from "../../src/talentx/devplan/seed";

const HR: Who = { me: "emp-028", role: "hr", approverId: null };
const GM: Who = { me: "emp-001", role: "gm", approverId: null };
/** The line manager of emp-017, emp-018 and emp-019. */
const LM: Who = { me: "emp-016", role: "manager", approverId: "emp-016" };
const EMP017: Who = { me: "emp-017", role: "employee", approverId: "emp-016" };
const EMP012: Who = { me: "emp-012", role: "employee", approverId: "emp-011" };
/** A manager of other people: not the line manager of emp-018. */
const OTHER_MGR: Who = { me: "emp-004", role: "manager",
  approverId: "emp-016" };
const IT: Who = { me: "emp-030", role: "it", approverId: null };
const stamp = (w: Who, on = "2026-10-27"): Stamp => ({ by: w.me, role: w.role,
  on });

let n = 0;
const ev = (w: Who, p: Payload, undone = false): DevEvent => ({
  id: `t${++n}`, stamp: stamp(w), p, undone });

describe("the seed", () => {
  const v = replay(SEED, []);
  it("holds four plans in four stages", () => {
    const at = (id: string) => stageOf(planOf(v, id)!);
    expect(at("emp-018")).toBe("draft");
    expect(at("emp-019")).toBe("in-progress");
    expect(at("emp-017")).toBe("awaiting-employee");
    expect(at("emp-012")).toBe("signed");
  });
  it("only the in-progress plan is locked with check-ins", () => {
    const p = planOf(v, "emp-019")!;
    expect(locked(p)).toBe(true);
    expect(p.checks).toHaveLength(2);
    expect(locked(planOf(v, "emp-012")!)).toBe(true);
    expect(planOf(v, "emp-012")!.checks).toHaveLength(0);
  });
  it("names real demo ids for the line manager and the employee", () => {
    expect(planOf(v, "emp-017")!.manager?.by).toBe("emp-016");
    expect(planOf(v, "emp-012")!.employee?.by).toBe("emp-012");
  });
});

describe("sign-off", () => {
  const open = replay([], [ev(HR, { kind: "open", personId: "emp-018" })]);
  it("only the line manager signs for the manager side", () => {
    expect(canSign(LM, "emp-018", "manager")).toBe(true);
    expect(canSign(HR, "emp-018", "manager")).toBe(false);
    expect(canSign(OTHER_MGR, "emp-018", "manager")).toBe(false);
    expect(refusal(open, { kind: "sign", personId: "emp-018",
      who: "manager" }, HR)).toBe("not-allowed");
  });
  it("only the employee signs for their own side", () => {
    expect(canSign(EMP017, "emp-017", "employee")).toBe(true);
    expect(canSign(LM, "emp-017", "employee")).toBe(false);
    expect(canSign(HR, "emp-017", "employee")).toBe(false);
  });
  it("cannot sign twice, and a plan with no plan cannot be signed", () => {
    const v = replay(SEED, []);
    expect(refusal(v, { kind: "sign", personId: "emp-017", who: "manager" },
      LM)).toBe("already-signed");
    expect(refusal(v, { kind: "sign", personId: "emp-020", who: "manager" },
      LM)).toBe("no-plan");
  });
  it("is final once both have signed: the signing cannot be taken back",
    () => {
      const opened = ev(HR, { kind: "open", personId: "emp-012" });
      const both = [
        ev(LM, { kind: "sign", personId: "emp-012", who: "manager" }),
        ev(EMP012, { kind: "sign", personId: "emp-012", who: "employee" })];
      const log = [...both, opened];
      const v = replay([], log);
      expect(locked(planOf(v, "emp-012")!)).toBe(true);
      expect(undoRefusal(v, log, both[0]!.id, LM)).toBe("locked");
      expect(undoRefusal(v, log, both[1]!.id, EMP012)).toBe("locked");
    });
  it("a signature can be taken back only while the other side has not signed",
    () => {
      const opened = ev(HR, { kind: "open", personId: "emp-017" });
      const mine = ev(LM, { kind: "sign", personId: "emp-017",
        who: "manager" });
      const log = [mine, opened];
      const v = replay([], log);
      expect(undoRefusal(v, log, mine.id, LM)).toBeNull();
      expect(undoRefusal(v, log, mine.id, HR)).toBe("not-allowed");
    });
});

describe("check-ins and statuses", () => {
  const v = replay(SEED, []);
  it("a check-in waits until both have signed", () => {
    const draft = replay(SEED, []);
    expect(refusal(draft, { kind: "checkin", personId: "emp-018",
      note: "n", status: "on-track", goalId: null }, LM)).toBe("not-agreed");
    expect(refusal(v, { kind: "checkin", personId: "emp-017",
      note: "n", status: "on-track", goalId: null }, LM)).toBe("not-agreed");
  });
  it("a check-in on a signed plan needs a note and a known goal", () => {
    expect(refusal(v, { kind: "checkin", personId: "emp-019", note: " ",
      status: "on-track", goalId: null }, LM)).toBe("note");
    expect(refusal(v, { kind: "checkin", personId: "emp-019", note: "ok",
      status: "on-track", goalId: "nope" }, LM)).toBe("no-goal");
    expect(refusal(v, { kind: "checkin", personId: "emp-019", note: "ok",
      status: "done", goalId: "dseed-2" }, LM)).toBeNull();
  });
  it("a goal or action status that does not change is refused", () => {
    expect(refusal(v, { kind: "goal-status", personId: "emp-019",
      goalId: "dseed-2", status: "not-started" }, LM)).toBe("no-change");
    expect(refusal(v, { kind: "action-status", personId: "emp-019",
      actionId: "dseed-5", status: "planned" }, LM)).toBe("no-change");
    expect(refusal(v, { kind: "action-status", personId: "emp-019",
      actionId: "dseed-5", status: "done" }, LM)).toBeNull();
  });
  it("a new step after both have signed is a new event, not an edit",
    () => {
      expect(refusal(v, { kind: "goal", personId: "emp-019",
        title: "Coach a new starter", measure: "Two starters signed off",
        target: "2027-03-31" }, LM)).toBeNull();
    });
  it("an action ends after it starts", () => {
    const base = { kind: "action" as const, personId: "emp-018",
      type: "course" as const, title: "Course", provider: "Zarqan Learning",
    };
    expect(refusal(v, { ...base, start: "2026-11-10", due: "2026-11-01" },
      LM)).toBe("dates");
    expect(refusal(v, { ...base, start: "2026-11-01", due: "2026-11-30" },
      LM)).toBeNull();
    expect(refusal(v, { ...base, start: "2026-11-01", due: "2026-11-30",
      provider: " " }, LM)).toBe("provider");
  });
  it("only the three action types are offered", () => {
    expect(refusal(v, { kind: "action", personId: "emp-018",
      type: "webinar" as never, title: "x", provider: "y",
      start: "2026-11-01", due: "2026-11-02" }, LM)).toBe("type");
  });
  it("a skill to grow must be in the company's list, and once", () => {
    expect(refusal(v, { kind: "skill", personId: "emp-018",
      skillId: "sk-unknown", level: 2 }, LM)).toBe("skill");
    expect(refusal(v, { kind: "skill", personId: "emp-018",
      skillId: "sk-recon", level: 2 }, LM)).toBe("already-skill");
    expect(refusal(v, { kind: "skill", personId: "emp-018",
      skillId: "sk-cash", level: 5 as never }, LM)).toBe("level");
  });
  it("the next action is the earliest open one", () => {
    expect(nextAction(planOf(v, "emp-019")!)?.id).toBe("dseed-5");
    expect(nextAction(planOf(v, "emp-018")!)).toBeNull();
  });
});

describe("dates", () => {
  it("reads only real calendar days, leap years included", () => {
    expect(isDay("2026-10-27")).toBe(true);
    expect(isDay("2028-02-29")).toBe(true);
    expect(isDay("2027-02-29")).toBe(false);
    expect(isDay("2026-13-01")).toBe(false);
    expect(isDay("2026-4-1")).toBe(false);
    expect(isDay("")).toBe(false);
  });
});

describe("who may see and write", () => {
  it("HR and the General manager see every plan and write any", () => {
    for (const w of [HR, GM]) {
      expect(canSeePlan(w, "emp-012")).toBe(true);
      expect(canEditPlan(w)).toBe(true);
    }
  });
  it("a line manager sees their reports and writes their plans", () => {
    expect(canSeePlan({ ...LM, approverId: "emp-016" }, "emp-017"))
      .toBe(true);
    expect(canSeePlan({ ...LM, approverId: "emp-011" }, "emp-012"))
      .toBe(false);
    expect(canEditPlan({ ...LM, approverId: "emp-016" })).toBe(true);
    expect(canEditPlan({ ...LM, approverId: "emp-011" })).toBe(false);
  });
  it("an employee sees only their own plan and cannot write", () => {
    expect(canSeePlan(EMP017, "emp-017")).toBe(true);
    expect(canSeePlan(EMP017, "emp-019")).toBe(false);
    expect(canEditPlan(EMP017)).toBe(false);
  });
  it("IT sees no plan at all", () => {
    for (const id of ["emp-017", "emp-019", "emp-012", "emp-030"]) {
      expect(canSeePlan(IT, id)).toBe(false);
    }
  });
});

describe("replay", () => {
  it("leaves out a step that was taken back", () => {
    const open = ev(HR, { kind: "open", personId: "emp-020" });
    expect(replay([], [open]).plans).toHaveLength(1);
    expect(replay([], [{ ...open, undone: true }]).plans).toHaveLength(0);
  });
  it("refuses to take back an opening that has steps in it", () => {
    const open = ev(HR, { kind: "open", personId: "emp-018" });
    const goal = ev(LM, { kind: "goal", personId: "emp-018", title: "t",
      measure: "m", target: "2027-01-31" });
    const v = replay([], [goal, open]);
    expect(undoRefusal(v, [goal, open], open.id, HR)).toBe("has-steps");
  });
  it("reads the picture from the log only after the opening", () => {
    const goal = ev(LM, { kind: "goal", personId: "emp-020", title: "t",
      measure: "m", target: "2027-01-31" });
    expect(replay([], [goal]).plans).toHaveLength(0);
  });
  it("the picture of a plan with an undone goal drops the goal", () => {
    const open = ev(HR, { kind: "open", personId: "emp-020" });
    const goal = ev(LM, { kind: "goal", personId: "emp-020", title: "t",
      measure: "m", target: "2027-01-31" });
    const v = replay([], [goal, open].map((e) => e === goal
      ? { ...e, undone: true } : e));
    expect(planOf(v, "emp-020")!.goals).toHaveLength(0);
    expect(planOf(v, "emp-020")!.openedBy.by).toBe("emp-028");
  });
});
