import { describe, expect, it } from "vitest";
import { candidatesFor, gigsOf, optedIn, requestsFor, sharedSkills,
  skillsOf } from "../../src/intel/ops/skills";
import { ctx, log, start } from "../helpers/ops";

const hr = "emp-028";
const lead = "emp-016";
const jose = "emp-017";

const post = (s = start("manager")) => log(s, { kind: "gig-post",
  gigId: "gig-1", title: "Archive clean-up", skills: ["sk-recon"], days: 3,
  from: "2026-11-09", to: "2026-11-13" }, lead);
const optIn = (s: ReturnType<typeof start>, id: string, on = true) =>
  log(s, { kind: "skill-opt", employeeId: id, optIn: on }, id);
const confirm = (s: ReturnType<typeof start>, id: string, key: string,
  name: string, level: number) => log(s, { kind: "skill-set",
  employeeId: id, skillId: key, level, name }, id);

describe("skills are the person's own to confirm", () => {
  it("starts as suggestions from the app's own records, never shared", () => {
    const c = ctx(start("employee"));
    const mine = skillsOf(c, jose);
    expect(mine.length).toBeGreaterThan(0);
    expect(mine.every((x) => x.state === "suggested")).toBe(true);
    expect(mine.every((x) => x.source !== "")).toBe(true);
    expect(sharedSkills(ctx(optIn(start("employee"), jose)), jose)).toEqual([]);
  });
  it("shares a skill only once it is opted in and confirmed", () => {
    let s = optIn(start("hr"), jose);
    const key = skillsOf(ctx(s), jose)[0]!;
    s = confirm(s, jose, key.key, key.name, key.level);
    const shared = sharedSkills(ctx(s), jose);
    expect(shared.map((x) => x.key)).toEqual([key.key]);
    expect(shared[0]!.state).toBe("confirmed");
  });
  it("marks an edit as edited and a typed skill as typed", () => {
    let s = start("employee");
    const key = skillsOf(ctx(s), jose)[0]!;
    s = confirm(s, jose, key.key, key.name, key.level === 4 ? 3 : 4);
    s = confirm(s, jose, "typed:Arabic drafting", "Arabic drafting", 3);
    const now = skillsOf(ctx(s), jose);
    expect(now.find((x) => x.key === key.key)!.state).toBe("edited");
    expect(now.find((x) => x.key === "typed:Arabic drafting")!.state)
      .toBe("typed");
  });
  it("removes a skill the person removes", () => {
    let s = start("employee");
    const key = skillsOf(ctx(s), jose)[0]!;
    s = log(s, { kind: "skill-set", employeeId: jose, skillId: key.key,
      level: null, name: key.name }, jose);
    expect(skillsOf(ctx(s), jose).some((x) => x.key === key.key)).toBe(false);
  });
  it("takes the skills out of every match when consent is withdrawn", () => {
    let s = optIn(start("hr"), jose);
    s = confirm(s, jose, "sk-recon", "Reconciliation", 3);
    s = post(s);
    expect(candidatesFor(ctx(s), gigsOf(ctx(s))[0]!).map((x) => x.employeeId))
      .toContain(jose);
    s = optIn(s, jose, false);
    expect(optedIn(ctx(s), jose)).toBe(false);
    expect(candidatesFor(ctx(s), gigsOf(ctx(s))[0]!)).toEqual([]);
  });
});

describe("the internal-gig matcher", () => {
  const ready = () => {
    let s = optIn(start("manager"), jose);
    s = confirm(s, jose, "sk-recon", "Reconciliation", 3);
    // A second person who has not opted in, but has the same skill.
    s = confirm(s, "emp-018", "sk-recon", "Reconciliation", 3);
    return post(s);
  };
  it("never reaches a person who has not opted in", () => {
    const c = ctx(ready());
    const ids = candidatesFor(c, gigsOf(c)[0]!).map((x) => x.employeeId);
    expect(ids).toEqual([jose]);
  });
  it("sends a request only on Ask, and only a Yes puts them on it", () => {
    let s = ready();
    let c = ctx(s);
    const g = gigsOf(c)[0]!;
    expect(candidatesFor(c, g)[0]!.status).toBe("none");
    s = log(s, { kind: "gig-ask", gigId: g.id, employeeId: jose }, lead);
    c = ctx(s);
    expect(candidatesFor(c, g)[0]!.status).toBe("asked");
    expect(requestsFor(c, jose).map((x) => x.id)).toEqual([g.id]);
    const yes = log(s, { kind: "gig-answer", gigId: g.id, employeeId: jose,
      yes: true }, jose);
    expect(candidatesFor(ctx(yes), g)[0]!.status).toBe("yes");
  });
  it("does not show the poster that a person declined", () => {
    let s = ready();
    const g = gigsOf(ctx(s))[0]!;
    s = log(s, { kind: "gig-ask", gigId: g.id, employeeId: jose }, lead);
    s = log(s, { kind: "gig-answer", gigId: g.id, employeeId: jose,
      yes: false }, jose);
    const word = candidatesFor(ctx(s), g)[0]!.status;
    expect(word).toBe("unavailable");
    expect(requestsFor(ctx(s), jose)).toEqual([]);
  });
  it("treats booked leave in the window like a decline", () => {
    const s = ready();
    const c = ctx(s);
    const g = gigsOf(c)[0]!;
    const away = { ...c, leave: [...c.leave, { employeeId: jose,
      startDate: "2026-11-10", endDate: "2026-11-11" }] };
    expect(candidatesFor(away, g)[0]!.status).toBe("unavailable");
  });
  it("skips the poster and anyone with no fitting skill", () => {
    let s = optIn(start("manager"), lead);
    s = confirm(s, lead, "sk-recon", "Reconciliation", 3);
    s = post(s);
    const c = ctx(s);
    expect(candidatesFor(c, gigsOf(c)[0]!)).toEqual([]);
    expect(hr).toBeTruthy();
  });
});
