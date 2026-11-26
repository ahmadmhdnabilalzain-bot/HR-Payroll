import { POLICY_ACK_NOTE } from "@payroll/contract";
import { beforeAll, describe, expect, it } from "vitest";
import { ackDueDate } from "../src/talent/policy-ack";
import { seedCompany, type Seeded, type SeedUser } from "./helpers/seed";
import { must, talentHit } from "./helpers/seed-talent";
import { keepSessions } from "./helpers/seed-time";
import { callBytes, fakePdf, makeApp, upload } from "./helpers/test-app";

let ctx: Awaited<ReturnType<typeof makeApp>>;
let s: Seeded;
let hit: ReturnType<typeof talentHit>;
let docId = "";
let deptId = "";

const ALL = { allStaff: true, departmentIds: [], employeeIds: [],
  roles: [] };

async function file(n: string) {
  return (await upload(ctx.app, s.hr.token, s.companyId, `${n}.pdf`,
    fakePdf(n))).id as string;
}

async function newVersion(id: string) {
  return must(hit(s.hr, "POST", `/v1/library/${id}/versions`,
    { fileId: await file(`v-${Math.random()}`), requiresAck: true }), 201);
}

const ack = async (u: SeedUser, id: string) => {
  const d = await must(hit(u, "GET", `/v1/library/${id}`), 200);
  return must(hit(u, "POST", `/v1/library/${id}/acknowledge`,
    { versionId: d.current.id }), 200);
};

beforeAll(async () => {
  ctx = await makeApp({ start: "2026-03-01T06:00:00.000Z" });
  s = await seedCompany(ctx, "pack");
  hit = talentHit(ctx, s);
  const d = await must(hit(s.hr, "POST", "/v1/library", { title: "Leave",
    category: "policy", fileId: await file("leave"), requiresAck: true,
    audience: ALL }), 201);
  docId = d.id;
  deptId = (await must(hit(s.hr, "POST", "/v1/departments",
    { name: "Finance" }), 201)).id;
  for (const e of [s.emp.report, s.emp.report2]) {
    await must(hit(s.hr, "PATCH", `/v1/employees/${e}`,
      { departmentId: deptId }), 200);
  }
  await ack(s.employee, docId);
  const r = await callBytes(ctx.app, s.manager.token, s.companyId,
    `/v1/library/${docId}/download`);
  expect(r.status).toBe(200);
});

describe("policy acknowledgement tracking", () => {
  it("ack_due_date_pure", () => {
    expect(ackDueDate("2026-03-01T06:00:00.000Z", 14)).toBe("2026-03-15");
    expect(ackDueDate("2026-02-28T20:30:00.000Z", 1)).toBe("2026-03-02");
  });

  it("policy_overview_counts_and_due", async () => {
    const o = await must(hit(s.hr, "GET", "/v1/policy-acknowledgements"),
      200);
    const d = o.documents.find((x: { documentId: string }) =>
      x.documentId === docId);
    expect(d).toMatchObject({ dueDate: "2026-03-15", overdue: 0,
      counts: { acknowledged: 1, viewed: 1, pending: 2 } });
    expect(o.note).toBe(POLICY_ACK_NOTE);
    await keepSessions(ctx);
    ctx.clock.now = new Date("2026-03-15T12:00:00.000Z");
    const on15 = await must(hit(s.hr, "GET", "/v1/policy-acknowledgements"),
      200);
    expect(on15.documents[0].overdue).toBe(0);
    ctx.clock.now = new Date("2026-03-15T20:30:00.000Z");
    const on16 = await must(hit(s.hr, "GET", "/v1/policy-acknowledgements"),
      200);
    expect(on16.asOf).toBe("2026-03-16");
    expect(on16.documents[0].overdue).toBe(3);
  });

  it("policy_overview_by_department", async () => {
    const o = await must(hit(s.hr, "GET", "/v1/policy-acknowledgements"),
      200);
    expect(o.documents[0].byDepartment).toEqual([
      { departmentId: deptId, name: "Finance", acknowledged: 1,
        outstanding: 1 },
      { departmentId: null, name: "No department", acknowledged: 0,
        outstanding: 2 }]);
    const f = await must(hit(s.hr, "GET",
      `/v1/policy-acknowledgements?departmentId=${deptId}`), 200);
    expect(f.documents[0].byDepartment.length).toBe(1);
    expect(f.documents[0].counts).toEqual({ acknowledged: 1, viewed: 0,
      pending: 1 });
  });

  it("policy_overview_owner_hr_only", async () => {
    const r = await hit(s.manager, "GET", "/v1/policy-acknowledgements");
    expect(r.status).toBe(403);
  });

  it("policy_history_newest_first", async () => {
    await newVersion(docId);
    const e = await must(hit(s.employee, "GET",
      `/v1/library/${docId}/versions`), 200);
    expect(e.items.map((v: { version: number }) => v.version))
      .toEqual([2, 1]);
    expect(e.items.map((v: { current: boolean }) => v.current))
      .toEqual([true, false]);
    expect(e.items.every((v: { counts: unknown }) => v.counts === null))
      .toBe(true);
    expect(e.items[1].myReceipt.acknowledgedAt).not.toBeNull();
    const o = await must(hit(s.owner, "GET",
      `/v1/library/${docId}/versions`), 200);
    expect(o.items[1].counts).toEqual({ acknowledged: 1, viewed: 1 });
    expect(o.items[0].counts).toEqual({ acknowledged: 0, viewed: 0 });
  });

  it("policy_history_audience_404", async () => {
    const d = await must(hit(s.hr, "POST", "/v1/library", { title: "Few",
      category: "policy", fileId: await file("few"), requiresAck: false,
      audience: { ...ALL, allStaff: false, employeeIds: [s.emp.report2] } }),
    201);
    const r = await hit(s.employee, "GET", `/v1/library/${d.id}/versions`);
    expect(r.status).toBe(404);
  });

  it("policy_my_due_list", async () => {
    const list = async () => (await must(hit(s.employee, "GET",
      "/v1/me/acknowledgements-due"), 200)).items.map((x: {
      documentId: string }) => x.documentId);
    expect(await list()).toContain(docId);
    await ack(s.employee, docId);
    expect(await list()).not.toContain(docId);
    await newVersion(docId);
    expect(await list()).toContain(docId);
  });

  it("policy_note_has_no_signature_word", () => {
    expect(POLICY_ACK_NOTE).not.toMatch(/sign|binding|compliant/i);
  });
});
