import { beforeAll, describe, expect, it } from "vitest";
import { seedCompany, type Seeded, type SeedUser } from "./helpers/seed";
import { addMember } from "./helpers/seed-hr";
import {
  addPeers,
  cycleBody,
  FIVE_LEVELS,
  must,
  openCycle,
  talentHit,
  type Peer,
} from "./helpers/seed-talent";
import { makeApp } from "./helpers/test-app";

let ctx: Awaited<ReturnType<typeof makeApp>>;
let s: Seeded;
let hit: ReturnType<typeof talentHit>;
let scaleId = "";
let peers: Peer[] = [];
let other: SeedUser;
let cycle = { cycleId: "", appraisals: new Map<string, string>() };
let leaver = "";
let joiner = "";

const appr = () => cycle.appraisals.get(s.emp.report)!;
const save = (u: SeedUser, kind: string, body: unknown) =>
  hit(u, "PUT", `/v1/appraisals/${appr()}/reviews/${kind}`, body);
const peerAnswer = (n: number, submit = true) => ({ submit, answers: [
  { questionId: "q1", rating: 3, comment: `PEER-SENTINEL-${n}` }] });

beforeAll(async () => {
  ctx = await makeApp();
  s = await seedCompany(ctx, "appr");
  hit = talentHit(ctx, s);
  scaleId = (await must(hit(s.hr, "POST", "/v1/rating-scales",
    { name: "Five", levels: FIVE_LEVELS }), 201)).id;
  peers = await addPeers(ctx, s, 4, "a");
  other = await addMember(ctx, s, "other.appr@example.com", "employee",
    s.emp.outsider);
  const mk = (n: string, joining: string) => must(hit(s.owner, "POST",
    "/v1/employees", { number: n, fullName: `X ${n}`, jobTitle: "Clerk",
      nationality: "IN", workerClass: "expat-full-time",
      joiningDate: joining }), 201);
  leaver = (await mk("L-1", "2020-01-01")).id;
  await must(hit(s.hr, "PATCH", `/v1/employees/${leaver}`,
    { lastWorkingDate: "2026-02-01" }), 200);
  joiner = (await mk("J-1", "2026-09-01")).id;
  cycle = await openCycle(ctx, s, scaleId);
});

describe("appraisal cycles", () => {
  it("appraisal_open_snapshots", async () => {
    expect(cycle.appraisals.has(s.emp.report)).toBe(true);
    expect(cycle.appraisals.has(leaver)).toBe(false);
    expect(cycle.appraisals.has(joiner)).toBe(false);
    await must(hit(s.hr, "PATCH", `/v1/employees/${s.emp.report}`,
      { managerId: s.emp.outsider }), 200);
    const a = await hit(s.hr, "GET", `/v1/appraisals/${appr()}`);
    expect(a.body.manager.employeeId).toBe(s.emp.manager);
    await must(hit(s.hr, "PATCH", `/v1/employees/${s.emp.report}`,
      { managerId: s.emp.manager }), 200);
    await must(hit(s.hr, "PATCH", `/v1/rating-scales/${scaleId}`,
      { levels: FIVE_LEVELS.map((l) => ({ ...l, label: "Changed" })) }),
    200);
    const c = await hit(s.hr, "GET", `/v1/appraisal-cycles/${cycle.cycleId}`);
    expect(c.body.scale[0].label).toBe("Needs improvement");
    expect(c.body.participantCount).toBe(cycle.appraisals.size);
  });

  it("appraisal_open_twice_409", async () => {
    const r = await hit(s.hr, "POST",
      `/v1/appraisal-cycles/${cycle.cycleId}/open`);
    expect(r.status).toBe(409);
    expect(r.body.error.code).toBe("CYCLE_NOT_DRAFT");
    const p = await hit(s.hr, "PATCH",
      `/v1/appraisal-cycles/${cycle.cycleId}`, { name: "Late" });
    expect(p.status).toBe(409);
  });

  it("appraisal_self_review_flow", async () => {
    const d = await save(s.employee, "self", { submit: false, answers: [
      { questionId: "q1", rating: 3 }] });
    expect(d.status, d.text).toBe(200);
    const m0 = await hit(s.manager, "GET", `/v1/appraisals/${appr()}`);
    expect(m0.body.self).toBeNull();
    expect(m0.body.selfStatus).toBe("draft");
    const ok = await save(s.employee, "self", { submit: true, answers: [
      { questionId: "q1", rating: 4 },
      { questionId: "q2", comment: "Shipped the ledger" }] });
    expect(ok.status, ok.text).toBe(200);
    const again = await save(s.employee, "self", { submit: false,
      answers: [] });
    expect(again.status).toBe(409);
    expect(again.body.error.code).toBe("REVIEW_SUBMITTED");
    const m = await hit(s.manager, "GET", `/v1/appraisals/${appr()}`);
    expect(m.body.self.status).toBe("submitted");
    expect(m.body.self.answers[0].rating).toBe(4);
  });

  it("appraisal_incomplete_submit", async () => {
    const r = await save(s.manager, "manager", { submit: true, answers: [
      { questionId: "q1", rating: 4 }] });
    expect(r.status).toBe(422);
    expect(r.body.error.code).toBe("REVIEW_INCOMPLETE");
    expect(r.body.error.detail.missing).toContain("overallRating");
  });

  it("appraisal_rating_not_in_scale", async () => {
    const r = await save(s.manager, "manager", { submit: false, answers: [
      { questionId: "q1", rating: 7 }] });
    expect(r.status).toBe(422);
    expect(r.body.error.code).toBe("RATING_NOT_IN_SCALE");
  });

  it("appraisal_text_question_rating_422", async () => {
    const r = await save(s.manager, "manager", { submit: false, answers: [
      { questionId: "q2", rating: 3 }] });
    expect(r.status).toBe(422);
    expect(r.body.error.code).toBe("ANSWER_INVALID");
  });

  it("appraisal_peer_rules", async () => {
    const nominate = (ids: string[]) => hit(s.manager, "PUT",
      `/v1/appraisals/${appr()}/peers`, { peerEmployeeIds: ids });
    const self = await nominate([s.emp.report]);
    expect(self.status).toBe(422);
    expect(self.body.error.code).toBe("PEER_INVALID");
    expect((await nominate([s.emp.manager])).body.error.code)
      .toBe("PEER_INVALID");
    const four = await nominate(peers.map((p) => p.employeeId));
    expect(four.status).toBe(422);
    expect(four.body.error.code).toBe("PEER_COUNT");
    const ok = await nominate(peers.slice(0, 3).map((p) => p.employeeId));
    expect(ok.status, ok.text).toBe(200);
    expect(ok.body.peerNominees.length).toBe(3);
    const outsider = await save(peers[3]!, "peer", peerAnswer(9));
    expect(outsider.status).toBe(404);
    const tasks = await hit(peers[0]!, "GET", "/v1/me/peer-reviews");
    expect(tasks.body.items.map((x: { appraisalId: string }) =>
      x.appraisalId)).toEqual([appr()]);
  });

  it("appraisal_peers_below_threshold_hidden", async () => {
    for (const n of [0, 1]) {
      const r = await save(peers[n]!, "peer", peerAnswer(n));
      expect(r.status, r.text).toBe(200);
      expect(r.body.myPeerReview.status).toBe("submitted");
      expect(r.body.self).toBeNull();
    }
    await ctx.deps.db.query(
      "UPDATE appraisal_cycles SET status = 'closed' WHERE id = $1",
      [cycle.cycleId]);
    const sub = await hit(s.employee, "GET", `/v1/appraisals/${appr()}`);
    expect(sub.body.peers.shown).toBe(false);
    expect(sub.text).not.toContain("PEER-SENTINEL");
    await ctx.deps.db.query(
      "UPDATE appraisal_cycles SET status = 'open' WHERE id = $1",
      [cycle.cycleId]);
  });

  it("appraisal_peer_authors_hidden", async () => {
    const r = await save(peers[2]!, "peer", peerAnswer(2));
    expect(r.status).toBe(200);
    const open = await hit(s.manager, "GET", `/v1/appraisals/${appr()}`);
    expect(open.body.peers).toBeNull();
    await ctx.deps.db.query(
      "UPDATE appraisal_cycles SET status = 'closed' WHERE id = $1",
      [cycle.cycleId]);
    for (const u of [s.employee, s.manager]) {
      const v = await hit(u, "GET", `/v1/appraisals/${appr()}`);
      expect(v.body.peers.shown).toBe(true);
      expect(v.body.peers.questions[0].comments).toEqual(
        ["PEER-SENTINEL-0", "PEER-SENTINEL-1", "PEER-SENTINEL-2"]);
      const peersText = JSON.stringify(v.body.peers);
      for (const p of peers) {
        expect(peersText).not.toContain(p.employeeId);
        expect(peersText).not.toContain("Peer a");
      }
    }
    const hr = await hit(s.hr, "GET", `/v1/appraisals/${appr()}`);
    type R = { author: { employeeId: string } };
    expect(hr.body.peers.reviews.map((x: R) => x.author.employeeId).sort())
      .toEqual(peers.slice(0, 3).map((p) => p.employeeId).sort());
  });

  it("appraisal_employee_cannot_see_others", async () => {
    const r = await hit(other, "GET", `/v1/appraisals/${appr()}`);
    expect(r.status).toBe(404);
    const l = await hit(other, "GET", "/v1/appraisals");
    type A = { employee: { employeeId: string } };
    const mine = l.body.items.map((a: A) => a.employee.employeeId);
    expect(mine).toEqual([s.emp.outsider]);
  });

  it("appraisal_answers_encrypted", async () => {
    const rows = await ctx.deps.db.query(
      "SELECT * FROM appraisal_reviews");
    expect(rows.length).toBeGreaterThan(0);
    expect(JSON.stringify(rows)).not.toContain("PEER-SENTINEL");
    expect(JSON.stringify(rows)).not.toContain("Shipped the ledger");
  });

  it("appraisal_audit_has_no_rating", async () => {
    const rows = await ctx.deps.db.query<{ action: string; data: unknown }>(
      "SELECT action, data FROM audit_events WHERE action LIKE 'appraisal.%'");
    expect(rows.map((r) => r.action)).toContain(
      "appraisal.review.submitted");
    const text = JSON.stringify(rows);
    expect(text).not.toMatch(/overallRating|"rating"|comment|SENTINEL/);
  });

  it("appraisal_no_participants_and_disabled_kind", async () => {
    const d = await must(hit(s.hr, "POST", "/v1/departments",
      { name: "Empty" }), 201);
    const c = await must(hit(s.hr, "POST", "/v1/appraisal-cycles",
      cycleBody(scaleId, { participants: { departmentIds: [d.id] } })), 201);
    const r = await hit(s.hr, "POST", `/v1/appraisal-cycles/${c.id}/open`);
    expect(r.status).toBe(422);
    expect(r.body.error.code).toBe("NO_PARTICIPANTS");
    const noSelf = await openCycle(ctx, s, scaleId, { selfReview: false });
    const id = noSelf.appraisals.get(s.emp.report)!;
    const x = await hit(s.employee, "PUT",
      `/v1/appraisals/${id}/reviews/self`, { submit: false, answers: [] });
    expect(x.status).toBe(409);
    expect(x.body.error.code).toBe("REVIEW_KIND_DISABLED");
  });
});
