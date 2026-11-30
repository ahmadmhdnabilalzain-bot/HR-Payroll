import { describe, expect, it } from "vitest";
import { waitingCount } from "../../src/demo/approvals";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type DemoState, type Role }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { ALUMNI_SEED } from "@payroll/demo-data";
import { ALL_AREAS } from "../../src/nav/areas";
import { mayOpen } from "../../src/nav/registry";
import { seatOf } from "../../src/nav/seats";
import { candViews } from "../../src/recruiting/log";
import { reqViews } from "../../src/recruiting/reqs";
import { DEMO_BOARD } from "../../src/postings/boards";
import { mayAct, maySee } from "../../src/postings/access";
import { EMPTY, problems, vacancies, vacancyOf }
  from "../../src/postings/careers";
import { openReqs, postingOf, tryBuild } from "../../src/postings/log";
import { scoreOne, rank, type Candidate } from "../../src/postings/match";
import { alumniPeople, poolPeople } from "../../src/postings/people";
import { skillsOf } from "../../src/postings/skills";
import type { PostOp } from "../../src/postings/state";
import { en } from "../../src/i18n/en";
import { ar } from "../../src/i18n/ar";

const d = buildDemoData();
const on = d.hiring.asOf;
const as = (s: DemoState, role: Role): DemoState => ({ ...s, role });
const step = (s: DemoState, role: Role, op: PostOp): DemoState =>
  reduce(as(s, role), { type: "postings", op, by: personFor(d, role), role,
    on });
const first = (): string => openReqs(d, INITIAL)[0]!.key;

describe("the Demo board", () => {
  const post = { title: "Analyst", summary: "A long enough summary here.",
    duties: ["Do the work"], mustHave: [], niceToHave: [],
    closing: "2026-12-20", place: "Dubai" };
  it("builds a good post", () => {
    expect(DEMO_BOARD.build(post, "2026-11-30")).toEqual({ ok: true,
      lines: 2 });
  });
  it("says why a post cannot be built", () => {
    const why = (p: Partial<typeof post>) => DEMO_BOARD.build(
      { ...post, ...p }, "2026-11-30");
    expect(why({ title: " " })).toEqual({ ok: false, reason: "no-title" });
    expect(why({ summary: "short" })).toEqual({ ok: false,
      reason: "no-summary" });
    expect(why({ duties: [] })).toEqual({ ok: false, reason: "no-duties" });
    expect(why({ closing: "" })).toEqual({ ok: false,
      reason: "no-closing" });
    expect(why({ closing: "2026-11-01" })).toEqual({ ok: false,
      reason: "past-closing" });
  });
});

describe("posting records", () => {
  it("start as drafts for every open requisition", () => {
    expect(openReqs(d, INITIAL).length).toBeGreaterThan(0);
    const v = postingOf(INITIAL.postLog, first(), DEMO_BOARD.id);
    expect(v.status).toBe("draft");
  });

  it("post, close and repost, each with an audit line", () => {
    const key = first();
    const post = (s: DemoState, repost: boolean): DemoState => {
      const r = reqViews(d, s).find((x) => x.key === key)!;
      const res = tryBuild(d, s, r, DEMO_BOARD.id);
      return step(s, "hr", { kind: "post", reqKey: key,
        boardId: DEMO_BOARD.id, repost, outcome: res.ok ? { ok: true }
          : { ok: false, reason: res.reason } });
    };
    const a = post(INITIAL, false);
    const was = postingOf(a.postLog, key, DEMO_BOARD.id);
    expect(["posted", "failed"]).toContain(was.status);
    const b = step(a, "hr", { kind: "close", reqKey: key,
      boardId: DEMO_BOARD.id });
    if (was.status === "posted") {
      expect(postingOf(b.postLog, key, DEMO_BOARD.id).status)
        .toBe("closed");
    }
    const c = step(INITIAL, "hr", { kind: "post", reqKey: key,
      boardId: DEMO_BOARD.id, repost: false, outcome: { ok: true } });
    const live = postingOf(c.postLog, key, DEMO_BOARD.id);
    expect(live.status).toBe("posted");
    expect(live.ref).toBe("DB-0001");
    const e = step(c, "hr", { kind: "close", reqKey: key,
      boardId: DEMO_BOARD.id });
    const f = step(e, "hr", { kind: "post", reqKey: key,
      boardId: DEMO_BOARD.id, repost: true, outcome: { ok: true } });
    expect(postingOf(f.postLog, key, DEMO_BOARD.id).posts).toBe(2);
    const line = auditFor({ type: "postings", by: "x", role: "hr", on,
      op: { kind: "close", reqKey: key, boardId: DEMO_BOARD.id } }, c, d);
    expect(line?.action).toBe("people.posting-closed");
  });

  it("a failed post keeps its reason", () => {
    const key = first();
    const s = step(INITIAL, "hr", { kind: "post", reqKey: key,
      boardId: DEMO_BOARD.id, repost: false,
      outcome: { ok: false, reason: "no-duties" } });
    const v = postingOf(s.postLog, key, DEMO_BOARD.id);
    expect(v.status).toBe("failed");
    expect(v.reason).toBe("no-duties");
  });

  it("is for HR and the General manager only; HR acts", () => {
    expect(maySee("hr")).toBe(true);
    expect(maySee("gm")).toBe(true);
    for (const r of ["manager", "employee", "it"] as const) {
      expect(maySee(r)).toBe(false);
    }
    expect(mayAct({ role: "hr", readOnly: false })).toBe(true);
    expect(mayAct({ role: "gm", readOnly: false })).toBe(false);
    const route = { section: "people" as const,
      rest: ["recruiting", "postings"] };
    expect(ALL_AREAS.some((a) => a.id === "people.rec-postings")).toBe(true);
    expect(mayOpen(seatOf({ ...INITIAL, role: "hr" }), route)).toBe(true);
    expect(mayOpen(seatOf({ ...INITIAL, role: "it" }), route)).toBe(false);
  });
});

describe("the career page", () => {
  it("lists published open requisitions only, with no pay", () => {
    const list = vacancies(d, INITIAL);
    expect(list.length).toBeGreaterThan(0);
    const open = openReqs(d, INITIAL).map((r) => r.key);
    for (const v of list) {
      expect(open).toContain(v.key);
      expect(JSON.stringify(v)).not.toMatch(/AED|salary|basic|gross/i);
    }
    expect(vacancyOf(d, INITIAL, "nope")).toBeNull();
  });

  it("takes an application: a candidate on the pipeline, one audit line",
    () => {
      const v = vacancies(d, INITIAL)[0]!;
      const op: PostOp = { kind: "apply", reqKey: v.key,
        name: "Test Applicant", email: "test.applicant@example.test",
        phone: "+971 50 000 0000", note: "Hello", cv: "Ten years" };
      const before = candViews(d, INITIAL).length;
      const act = { type: "postings" as const, op, by: "x", role: "hr" as
        Role, on };
      const line = auditFor(act, INITIAL, d)!;
      expect(line.summary).toContain("from the career page");
      expect(line.summary).not.toContain("Test Applicant");
      expect(line.summary).not.toContain("example.test");
      const s = reduce(INITIAL, act);
      const all = candViews(d, s);
      expect(all).toHaveLength(before + 1);
      const mine = all.find((c) => c.name === "Test Applicant")!;
      expect(mine.source).toBe("Career page");
      expect(mine.requisitionId).toBe(v.key);
      expect(mine.stageNow).toBe("applied");
      expect(mine.notes[0]?.text).toContain("Ten years");
      expect(line.subject.id).toBe(mine.id);
    });

  it("an application changes no headline count", () => {
    const v = vacancies(d, INITIAL)[0]!;
    const s = reduce(INITIAL, { type: "postings", by: "x", role: "hr", on,
      op: { kind: "apply", reqKey: v.key, name: "Ann Test",
        email: "ann@example.test", phone: "", note: "", cv: "" } });
    expect(waitingCount(d, as(s, "hr"))).toBe(waitingCount(d,
      as(INITIAL, "hr")));
  });

  it("checks the form", () => {
    const v = vacancies(d, INITIAL)[0]!;
    const bad = problems(EMPTY, d, INITIAL, v.key);
    expect(bad).toEqual(["name", "email", "consent"]);
    const ok = { ...EMPTY, name: "Ann", email: "a@b.co", consent: true };
    expect(problems(ok, d, INITIAL, v.key)).toEqual([]);
    expect(problems({ ...ok, phone: "abc" }, d, INITIAL, v.key))
      .toEqual(["phone"]);
    expect(problems({ ...ok, note: "x".repeat(301) }, d, INITIAL, v.key))
      .toEqual(["long"]);
    const s = reduce(INITIAL, { type: "postings", by: "x", role: "hr", on,
      op: { kind: "apply", reqKey: v.key, name: "Ann", email: "a@b.co",
        phone: "", note: "", cv: "" } });
    expect(problems(ok, d, s, v.key)).toEqual(["duplicate"]);
  });
});

describe("the match", () => {
  const who = (jobKey: string, departmentId: string): Candidate =>
    ({ source: "pool", id: "x", name: jobKey, jobKey, departmentId,
      roleText: jobKey });
  const target = { jobKey: "credit-analyst", departmentId: "dept-credit" };

  it("scores by the shown rule", () => {
    const same = scoreOne(target, who("credit-analyst", "dept-credit"));
    expect(same.score).toBe(100);
    expect(same.parts).toMatchObject({ sameJob: 40, skills: 45,
      sameDept: 15 });
    const dept = scoreOne(target, who("other", "dept-credit"));
    expect(dept.parts.sameJob).toBe(0);
    expect(dept.parts.sameDept).toBe(15);
    expect(dept.score).toBe(15 + 45);
    expect(scoreOne(target, who("teller", "dept-retail")).score).toBe(0);
  });

  it("drops zeros and sorts best first", () => {
    const hits = rank(target, [who("teller", "dept-retail"),
      who("other", "dept-credit"), who("credit-analyst", "dept-credit")]);
    expect(hits.map((h) => h.who.name)).toEqual(["credit-analyst",
      "other"]);
  });

  it("every job has skills", () => {
    expect(skillsOf("aml-analyst", "dept-compliance")).toContain("aml");
    expect(skillsOf("unknown", "dept-it")).toContain("systems");
    expect(skillsOf("unknown", "unknown")).toEqual([]);
  });

  it("reads only consented people", () => {
    const req = openReqs(d, INITIAL)[0]!;
    for (const p of poolPeople(d, INITIAL, req)) {
      const c = candViews(d, INITIAL).find((x) => x.id === p.id)!;
      expect(c.poolNow).toBe(true);
    }
    const names = alumniPeople(ALUMNI_SEED).map((a) => a.id);
    expect(names).not.toContain("al-003");
    expect(names).not.toContain("al-005");
    expect(names).toContain("al-001");
  });

  it("an invitation is logged and audited without a name", () => {
    const key = first();
    const op: PostOp = { kind: "invite", reqKey: key, source: "alumni",
      personId: "al-001" };
    const act = { type: "postings" as const, op, by: "x", role: "hr" as
      Role, on };
    const line = auditFor(act, INITIAL, d)!;
    expect(line.action).toBe("people.invited-to-apply");
    expect(line.summary).toContain("al-001");
    expect(line.summary).not.toContain("Rania");
    expect(reduce(INITIAL, act).postLog).toHaveLength(1);
  });
});

describe("Arabic parity", () => {
  it("has every key, with the same placeholders", () => {
    const keys = Object.keys(en.postings);
    const arCat = ar.postings as Record<string, string>;
    const enCat = en.postings as Record<string, string>;
    expect(Object.keys(arCat).sort()).toEqual([...keys].sort());
    const holes = (x: string): string[] =>
      [...x.matchAll(/\{(\w+)\}/g)].map((m) => m[1] ?? "").sort();
    for (const k of keys) {
      expect([k, holes(arCat[k] ?? "")]).toEqual([k, holes(enCat[k] ?? "")]);
    }
  });

  it("never says approved, and names no real board", () => {
    const all = JSON.stringify(en.postings).toLowerCase();
    expect(all).not.toContain("approved");
    expect(all).not.toMatch(/linkedin|indeed|bayt|naukri|glassdoor/);
  });
});
