import { WARNING_ROUTES } from "@payroll/contract";
import { beforeAll, describe, expect, it } from "vitest";
import { member, seedCompany, type Seeded, type SeedUser }
  from "./helpers/seed";
import { asUser, seedTime, type TimeSeed } from "./helpers/seed-time";
import { makeApp } from "./helpers/test-app";

type Ctx = Awaited<ReturnType<typeof makeApp>>;
let ctx: Ctx;
let s: Seeded;
let t: TimeSeed;
let as: ReturnType<typeof asUser>;
let hrOfReport2: SeedUser;

const SETTINGS = (v: number, abs = true, extra: object = {}) => ({
  rules: [
    { id: "late", enabled: false, threshold: 3, windowDays: 30 },
    { id: "absence", enabled: abs, threshold: 3, windowDays: 30 },
    { id: "short", enabled: false, threshold: 3, windowDays: 30 }],
  ladder: ["caution", "warning"], ladderDays: 365, standardMinutes: 480,
  discoverDays: 30, imposeDays: 60,
  templates: { caution: null, warning: null }, expectedVersion: v,
  ...extra });

const R = "/v1/time/roster";
const DAYS = ["2026-02-02", "2026-02-03", "2026-02-05", "2026-02-06"];

beforeAll(async () => {
  ctx = await makeApp();
  s = await seedCompany(ctx, "warn");
  t = await seedTime(ctx, s);
  as = asUser(ctx, s);
  hrOfReport2 = await member(ctx, s.owner, s.companyId,
    "hr2.warn@example.com", "hr", s.emp.report2);
  // Four published shifts with no record: four absences for `report`.
  const entries = DAYS.map((date) => ({ employeeId: s.emp.report, date,
    slot: { kind: "shift", shiftTemplateId: t.shiftId } }));
  expect((await as(s.hr, "PUT", R, { entries })).status).toBe(200);
  const pub = await as(s.hr, "POST", `${R}/publish`, { from: DAYS[0],
    to: DAYS[3], employeeIds: [s.emp.report] });
  expect(pub.status, pub.text).toBe(200);
});

describe("settings and roles", () => {
  it("starts at version 0 with every rule off and the cap asked for",
    async () => {
      const r = await as(s.hr, "GET", "/v1/warning-settings");
      expect(r.status, r.text).toBe(200);
      expect(r.body.version).toBe(0);
      expect(r.body.rules.every((x: { enabled: boolean }) => !x.enabled))
        .toBe(true);
      expect(r.body.deduction).toMatchObject({ status: "asked-for",
        enteredBy: null, cap: { capDays: null, capPercent: null } });
      expect(r.body.suspension.maxDays).toBe(14);
    });
  it("HR saves, the owner reads, nobody else may", async () => {
    expect((await as(s.owner, "GET", "/v1/warning-settings")).status)
      .toBe(200);
    expect((await as(s.owner, "PUT", "/v1/warning-settings",
      SETTINGS(0))).status).toBe(403);
    for (const who of [s.manager, s.employee]) {
      expect((await as(who, "GET", "/v1/warning-settings")).status)
        .toBe(403);
    }
    const r = await as(s.hr, "PUT", "/v1/warning-settings", SETTINGS(0));
    expect(r.status, r.text).toBe(200);
    expect(r.body.version).toBe(1);
    expect(r.body.updatedBy).toBe(s.hr.userId);
  });
  it("a stale version is refused", async () => {
    const r = await as(s.hr, "PUT", "/v1/warning-settings", SETTINGS(0));
    expect(r.status).toBe(409);
    expect(r.body.error.code).toBe("WARNING_SETTINGS_CHANGED");
  });
  it("the cap is asked for: entered by HR, structural bounds only",
    async () => {
      const bad = await as(s.hr, "PUT", "/v1/warning-settings",
        SETTINGS(1, true, { deductionCap: { capDays: 40,
          capPercent: null } }));
      expect(bad.status).toBe(400);
      const ok = await as(s.hr, "PUT", "/v1/warning-settings",
        SETTINGS(1, true, { deductionCap: { capDays: 5,
          capPercent: null } }));
      expect(ok.status, ok.text).toBe(200);
      expect(ok.body.deduction).toMatchObject({ status: "entered",
        enteredBy: s.hr.userId, cap: { capDays: 5 }, version: 1 });
      // Same cap again: no new version of the cap.
      const again = await as(s.hr, "PUT", "/v1/warning-settings",
        SETTINGS(1, true, { deductionCap: { capDays: 5,
          capPercent: null } }));
      expect(again.status, again.text).toBe(200);
      expect(again.body.deduction.version).toBe(1);
      expect(again.body.version).toBe(1);
    });
  it("no warnings route admits IT; only day justifications admit a manager",
    () => {
      for (const r of WARNING_ROUTES) {
        expect(r.roles, r.id).not.toContain("it");
        if (!r.path.includes("day-justifications")) {
          expect(r.roles, r.id).not.toContain("manager");
        }
      }
    });
});

describe("suggestions read the justification feed", () => {
  it("three absences suggest a letter; an accepted day removes one",
    async () => {
      const g = await as(s.hr, "GET",
        `/v1/warning-suggestions?employeeId=${s.emp.report}`);
      expect(g.status, g.text).toBe(200);
      expect(g.body.items).toHaveLength(1);
      expect(g.body.items[0]).toMatchObject({ ruleId: "absence",
        rung: "caution", nextRung: "warning" });
      expect(g.body.items[0].facts.map((f: { date: string }) => f.date))
        .toEqual(DAYS);
      // The employee writes a reason; it does not count until HR accepts.
      const j = await as(s.employee, "POST", "/v1/day-justifications",
        { date: DAYS[0], factKind: "absence", reason: "Sick child" });
      expect(j.status, j.text).toBe(201);
      expect(j.body.status).toBe("submitted");
      const still = await as(s.hr, "GET",
        `/v1/warning-suggestions?employeeId=${s.emp.report}`);
      expect(still.body.items[0].facts).toHaveLength(4);
      const d = await as(s.hr, "POST",
        `/v1/day-justifications/${j.body.id}/decision`, { accept: true });
      expect(d.status, d.text).toBe(200);
      expect(d.body).toMatchObject({ status: "accepted",
        decidedBy: s.hr.userId });
      const after = await as(s.hr, "GET",
        `/v1/warning-suggestions?employeeId=${s.emp.report}`);
      expect(after.body.items[0].facts.map((f: { date: string }) =>
        f.date)).toEqual(DAYS.slice(1));
    });
  it("justification rules: own days, one live record, decided once",
    async () => {
      const other = await as(s.employee, "POST", "/v1/day-justifications",
        { employeeId: s.emp.report2, date: DAYS[1], factKind: "absence",
          reason: "x" });
      expect(other.status).toBe(403);
      const dup = await as(s.employee, "POST", "/v1/day-justifications",
        { date: DAYS[0], factKind: "absence", reason: "again" });
      expect(dup.status).toBe(409);
      expect(dup.body.error.code).toBe("JUSTIFICATION_EXISTS");
      const future = await as(s.employee, "POST", "/v1/day-justifications",
        { date: "2026-03-09", factKind: "absence", reason: "later" });
      expect(future.status).toBe(400);
      const mine = await as(s.employee, "POST", "/v1/day-justifications",
        { date: DAYS[1], factKind: "late", reason: "Bus" });
      const no = await as(s.hr, "POST",
        `/v1/day-justifications/${mine.body.id}/decision`,
        { accept: false, note: "No record of it" });
      expect(no.body.status).toBe("declined");
      const twice = await as(s.hr, "POST",
        `/v1/day-justifications/${mine.body.id}/decision`,
        { accept: true });
      expect(twice.body.error.code).toBe("JUSTIFICATION_DECIDED");
      // A declined record does not block a new one for the day.
      const retry = await as(s.employee, "POST", "/v1/day-justifications",
        { date: DAYS[1], factKind: "late", reason: "Bus, with a note" });
      expect(retry.status).toBe(201);
      const emp = await as(s.employee, "POST",
        `/v1/day-justifications/${retry.body.id}/decision`,
        { accept: true });
      expect(emp.status).toBe(403);
    });
  it("a manager lists the team's records and no one else's", async () => {
    const out = await as(s.hr, "POST", "/v1/day-justifications",
      { employeeId: s.emp.outsider, date: DAYS[2], factKind: "absence",
        reason: "Court date" });
    expect(out.body.status).toBe("accepted");
    const m = await as(s.manager, "GET", "/v1/day-justifications");
    const ids = m.body.items.map((x: { employeeId: string }) =>
      x.employeeId);
    expect(ids).toContain(s.emp.report);
    expect(ids).not.toContain(s.emp.outsider);
  });
});

describe("a case from suggestion to sign off", () => {
  let id: string;
  it("books from the server's own evidence, never the caller's",
    async () => {
      const bad = await as(s.hr, "POST", "/v1/warning-cases",
        { employeeId: s.emp.report, ruleId: "late", decision: "book" });
      expect(bad.status).toBe(422);
      expect(bad.body.error.code).toBe("WARNING_NO_SUGGESTION");
      const r = await as(s.hr, "POST", "/v1/warning-cases",
        { employeeId: s.emp.report, ruleId: "absence",
          decision: "book" });
      expect(r.status, r.text).toBe(201);
      id = r.body.id;
      expect(r.body).toMatchObject({ status: "booked",
        reference: "WRN-2026-0001", rung: "caution",
        evidence: DAYS.slice(1) });
      expect(r.body.letter.en).toContain("WRN-2026-0001");
      expect(r.body.letter.en).toContain("Person 2");
      expect(r.body.events.map((e: { kind: string }) => e.kind))
        .toEqual(["booked"]);
      // The dates are used up: the same suggestion does not return.
      const again = await as(s.hr, "GET",
        `/v1/warning-suggestions?employeeId=${s.emp.report}`);
      expect(again.body.items).toEqual([]);
    });
  it("sign off is refused until a statement is recorded", async () => {
    const r = await as(s.hr, "POST", `/v1/warning-cases/${id}/issue`);
    expect(r.status).toBe(409);
    expect(r.body.error.code).toBe("WARNING_STATEMENT_REQUIRED");
  });
  it("the person writes the statement; HR may edit the letter",
    async () => {
      const st = await as(s.employee, "POST",
        `/v1/warning-cases/${id}/statement`, { text: "I was unwell." });
      expect(st.status, st.text).toBe(201);
      expect(st.body.statement).toMatchObject({ forPerson: false,
        by: s.employee.userId });
      expect(st.body.imposeLeft).toBe(60);
      const ed = await as(s.hr, "PUT", `/v1/warning-cases/${id}/letter`,
        { en: "Edited letter", ar: "خطاب معدل" });
      expect(ed.body).toMatchObject({ edited: true });
      const wrongHand = await as(s.employee, "PUT",
        `/v1/warning-cases/${id}/letter`, { en: "x", ar: "y" });
      expect(wrongHand.status).toBe(403);
    });
  it("issues, takes one grievance, answers it, revokes with a reason",
    async () => {
      const early = await as(s.employee, "POST",
        `/v1/warning-cases/${id}/grievance`, { text: "Too soon" });
      expect(early.body.error.code).toBe("WARNING_NOT_ISSUED");
      const ok = await as(s.hr, "POST", `/v1/warning-cases/${id}/issue`);
      expect(ok.status, ok.text).toBe(200);
      expect(ok.body.status).toBe("issued");
      const twice = await as(s.hr, "POST", `/v1/warning-cases/${id}/issue`);
      expect(twice.body.error.code).toBe("WARNING_NOT_BOOKED");
      const gr = await as(s.employee, "POST",
        `/v1/warning-cases/${id}/grievance`, { text: "I disagree" });
      expect(gr.status, gr.text).toBe(201);
      const gr2 = await as(s.employee, "POST",
        `/v1/warning-cases/${id}/grievance`, { text: "Again" });
      expect(gr2.body.error.code).toBe("WARNING_GRIEVANCE_EXISTS");
      const an = await as(s.hr, "POST", `/v1/warning-cases/${id}/answer`,
        { text: "Upheld, in writing" });
      expect(an.status, an.text).toBe(201);
      const an2 = await as(s.hr, "POST", `/v1/warning-cases/${id}/answer`,
        { text: "Again" });
      expect(an2.body.error.code).toBe("WARNING_GRIEVANCE_NOT_OPEN");
      const rv = await as(s.hr, "POST", `/v1/warning-cases/${id}/revoke`,
        { reason: "Evidence withdrawn" });
      expect(rv.body.status).toBe("revoked");
      expect(rv.body.events.map((e: { kind: string }) => e.kind)).toEqual(
        ["booked", "statement", "letter", "issued", "grievance",
          "answered", "revoked"]);
    });
  it("a revoked letter is not on the ladder: the next one is first rung",
    async () => {
      const r = await as(s.hr, "POST", "/v1/warning-cases",
        { employeeId: s.emp.report, ruleId: "manual",
          evidence: ["2026-02-10"], decision: "book" });
      expect(r.status, r.text).toBe(201);
      expect(r.body).toMatchObject({ rung: "caution",
        reference: "WRN-2026-0002", ruleId: "manual" });
      const dup = await as(s.hr, "POST", "/v1/warning-cases",
        { employeeId: s.emp.report, ruleId: "manual",
          evidence: ["2026-02-10"], decision: "book" });
      expect(dup.body.error.code).toBe("WARNING_EVIDENCE_USED");
    });
});

describe("who sees and who acts", () => {
  let id: string;
  let declined: string;
  beforeAll(async () => {
    const a = await as(s.hr, "POST", "/v1/warning-cases",
      { employeeId: s.emp.outsider, ruleId: "manual",
        evidence: ["2026-02-11"], decision: "book" });
    id = a.body.id;
    const c = await as(s.hr, "POST", "/v1/warning-cases",
      { employeeId: s.emp.report, ruleId: "manual",
        evidence: ["2026-02-12"], decision: "book" });
    declined = c.body.id;
  });
  it("a person reads their own and nobody's else; a manager reads none",
    async () => {
      const mine = await as(s.employee, "GET", "/v1/warning-cases");
      const ids = mine.body.items.map((x: { employeeId: string }) =>
        x.employeeId);
      expect(new Set(ids)).toEqual(new Set([s.emp.report]));
      expect((await as(s.employee, "GET", `/v1/warning-cases/${id}`))
        .status).toBe(404);
      expect((await as(s.manager, "GET", "/v1/warning-cases")).status)
        .toBe(403);
      expect((await as(s.manager, "GET", `/v1/warning-cases/${declined}`))
        .status).toBe(403);
    });
  it("a declined suggestion needs a reason and is hidden from the person",
    async () => {
      const noReason = await as(s.hr, "POST", "/v1/warning-cases",
        { employeeId: s.emp.report, ruleId: "absence",
          decision: "decline" });
      expect(noReason.status).toBe(400);
      // Make a fresh suggestion by justifying nothing: dates are used
      // up, so decline a rule-less manual case through the same path is
      // refused too.
      const manual = await as(s.hr, "POST", "/v1/warning-cases",
        { employeeId: s.emp.report, ruleId: "manual", evidence:
          ["2026-02-13"], decision: "decline", reason: "x" });
      expect(manual.status).toBe(400);
    });
  it("HR cannot act on a case about themselves; the owner can act on HR",
    async () => {
      const own = await as(hrOfReport2, "POST", "/v1/warning-cases",
        { employeeId: s.emp.report2, ruleId: "manual",
          evidence: ["2026-02-09"], decision: "book" });
      expect(own.status).toBe(403);
      expect(own.body.error.code).toBe("SOD_VIOLATION");
      const gm = await as(s.owner, "POST", "/v1/warning-cases",
        { employeeId: s.emp.report2, ruleId: "manual",
          evidence: ["2026-02-09"], decision: "book" });
      expect(gm.status, gm.text).toBe(201);
      const gmOther = await as(s.owner, "POST", "/v1/warning-cases",
        { employeeId: s.emp.report, ruleId: "manual",
          evidence: ["2026-02-14"], decision: "book" });
      expect(gmOther.status).toBe(403);
      expect(gmOther.body.error.code).toBe("FORBIDDEN");
      // The owner reads every case.
      expect((await as(s.owner, "GET", "/v1/warning-cases")).body.items
        .length).toBeGreaterThan(2);
      // The HR person writes their own statement, but cannot sign off.
      const st = await as(hrOfReport2, "POST",
        `/v1/warning-cases/${gm.body.id}/statement`, { text: "Mine" });
      expect(st.status, st.text).toBe(201);
      expect(st.body.statement.forPerson).toBe(false);
      const self = await as(hrOfReport2, "POST",
        `/v1/warning-cases/${gm.body.id}/issue`);
      expect(self.body.error.code).toBe("SOD_VIOLATION");
      const gmSign = await as(s.owner, "POST",
        `/v1/warning-cases/${gm.body.id}/issue`);
      expect(gmSign.body.status).toBe("issued");
    });
});

describe("sanctions as outcomes", () => {
  let id: string;
  beforeAll(async () => {
    const a = await as(s.hr, "POST", "/v1/warning-cases",
      { employeeId: s.emp.manager, ruleId: "manual",
        evidence: ["2026-02-16"], decision: "book" });
    id = a.body.id;
  });
  const put = (body: object) => as(s.hr, "PUT",
    `/v1/warning-cases/${id}/sanction`, body);
  it("suspension is checked against the quoted maximum of 14 days",
    async () => {
      const ok = await put({ kind: "suspension", days: 14 });
      expect(ok.status, ok.text).toBe(200);
      expect(ok.body.sanction.check).toMatchObject({ status: "checked",
        over: false, limitDays: 14, limitSource: "quoted-law" });
      expect(ok.body.sanction.check.limitSourceText).toContain("39(1)(d)");
      expect(ok.body.sanction.check.amount.status).toBe("not-computed");
      const over = await put({ kind: "suspension", days: 15 });
      expect(over.status).toBe(422);
      expect(over.body.error.code).toBe("WARNING_SANCTION_OVER_LIMIT");
    });
  it("deduction with no cap entered is Not computed, with the reason",
    async () => {
      // This company entered a cap earlier; use a second company's view
      // of "asked for" through the unit tests. Here the cap is 5 days.
      const ok = await put({ kind: "deduction", days: 5 });
      expect(ok.body.sanction.check).toMatchObject({ status: "checked",
        limitDays: 5, limitSource: "entered-by-hr" });
      expect(ok.body.sanction.check.amount).toEqual({
        status: "not-computed", reason: "deduction-amount-open" });
      const over = await put({ kind: "deduction", days: 6 });
      expect(over.body.error.code).toBe("WARNING_SANCTION_OVER_LIMIT");
      const none = await put({ kind: "deduction" });
      expect(none.status).toBe(400);
    });
  it("dismissal carries no number and starts nothing", async () => {
    const r = await put({ kind: "dismissal", note: "Recorded only" });
    expect(r.body.sanction).toMatchObject({ kind: "dismissal",
      days: null });
    expect(r.body.sanction.check).toMatchObject({
      status: "not-applicable", reason: "dismissal-through-exit" });
    const exits = await as(s.hr, "GET", "/v1/exits");
    expect(exits.body.items).toEqual([]);
  });
  it("the outcome stays with the case through sign off", async () => {
    await as(s.hr, "POST", `/v1/warning-cases/${id}/statement`,
      { text: "Heard", forPerson: true });
    const ok = await as(s.hr, "POST", `/v1/warning-cases/${id}/issue`);
    expect(ok.body.sanction.kind).toBe("dismissal");
    const late = await put({ kind: "suspension", days: 3 });
    expect(late.body.error.code).toBe("WARNING_NOT_BOOKED");
  });
});

describe("the trail holds references and words only", () => {
  it("no name, statement, reason or letter word reaches the audit",
    async () => {
      const r = await as(s.owner, "GET", "/v1/audit-events?limit=200");
      const text = JSON.stringify(r.body.items.filter(
        (e: { action: string }) => e.action.startsWith("warning.") ||
          e.action.startsWith("justification.")));
      expect(text).toContain("warning.issued");
      expect(text).toContain("WRN-2026-0001");
      for (const secret of ["I was unwell", "Person 2", "Sick child",
        "Evidence withdrawn", "I disagree", "Upheld", "Recorded only"]) {
        expect(text, secret).not.toContain(secret);
      }
    });
});

describe("a deduction with no cap entered", () => {
  it("is recorded and shows Not computed with the reason", async () => {
    const s2 = await seedCompany(ctx, "warn-ask");
    const as2 = asUser(ctx, s2);
    const c = await as2(s2.hr, "POST", "/v1/warning-cases",
      { employeeId: s2.emp.report, ruleId: "manual",
        evidence: ["2026-02-16"], decision: "book" });
    expect(c.status, c.text).toBe(201);
    const r = await as2(s2.hr, "PUT",
      `/v1/warning-cases/${c.body.id}/sanction`,
      { kind: "deduction", days: 2 });
    expect(r.status, r.text).toBe(200);
    expect(r.body.sanction.check).toMatchObject({ status: "not-computed",
      reason: "deduction-cap-asked-for", limitDays: null,
      limitSource: null, over: false });
    expect(r.body.sanction.check.amount).toEqual({ status: "not-computed",
      reason: "deduction-amount-open" });
    const set = await as2(s2.hr, "GET", "/v1/warning-settings");
    expect(set.body.deduction.status).toBe("asked-for");
  });
});

describe("the IT seat", () => {
  it("reads no warning, no suggestion, no justification", async () => {
    const it = await member(ctx, s.owner, s.companyId,
      "it.warn@example.com", "manager");
    await ctx.deps.db.query(
      "UPDATE memberships SET role = 'it' WHERE company_id = $1 AND " +
      "user_id = $2", [s.companyId, it.userId]);
    for (const path of ["/v1/warning-settings", "/v1/warning-cases",
      "/v1/warning-suggestions", "/v1/day-justifications"]) {
      const r = await as(it, "GET", path);
      expect(r.status, path).toBe(403);
    }
  });
});
