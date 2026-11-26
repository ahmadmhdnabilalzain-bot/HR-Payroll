import { TRAINING_NOTE } from "@payroll/contract";
import { beforeAll, describe, expect, it } from "vitest";
import { seedCompany, type Seeded } from "./helpers/seed";
import { must, seedTraining, talentHit } from "./helpers/seed-talent";
import { makeApp } from "./helpers/test-app";

let ctx: Awaited<ReturnType<typeof makeApp>>;
let s: Seeded;
let hit: ReturnType<typeof talentHit>;
let t = { courseId: "", requirementId: "" };
let mineId = "";

beforeAll(async () => {
  ctx = await makeApp();
  s = await seedCompany(ctx, "train");
  hit = talentHit(ctx, s);
  t = await seedTraining(ctx, s);
});

const assign = (who: "hr" | "manager", ids: string[]) => hit(s[who],
  "POST", "/v1/training-assignments", { courseId: t.courseId,
    employeeIds: ids, dueDate: "2026-03-31" });
const patch = (who: "hr" | "employee" | "manager", id: string,
  body: unknown) => hit(s[who], "PATCH", `/v1/training-assignments/${id}`,
  body);

describe("training", () => {
  it("training_assign_and_skip_duplicate", async () => {
    const a = await assign("hr", [s.emp.report, s.emp.report2]);
    expect(a.status, a.text).toBe(201);
    expect(a.body.created.length).toBe(2);
    type A = { id: string; employee: { employeeId: string } };
    mineId = a.body.created.find((x: A) =>
      x.employee.employeeId === s.emp.report).id;
    const again = await assign("hr", [s.emp.report, s.emp.report2]);
    expect(again.body.created).toEqual([]);
    expect(again.body.skipped.map((x: { employeeId: string }) =>
      x.employeeId).sort()).toEqual([s.emp.report, s.emp.report2].sort());
  });

  it("training_manager_scope", async () => {
    const no = await assign("manager", [s.emp.outsider]);
    expect(no.status).toBe(404);
    const ok = await assign("manager", [s.emp.manager]);
    expect(ok.status, ok.text).toBe(201);
  });

  it("training_self_complete", async () => {
    const future = await patch("employee", mineId, { status: "completed",
      completedOn: "2026-03-02" });
    expect(future.status).toBe(422);
    expect(future.body.error.code).toBe("COMPLETION_IN_FUTURE");
    const r = await patch("employee", mineId, { status: "completed",
      completedOn: "2026-03-01" });
    expect(r.status, r.text).toBe(200);
    expect(r.body).toMatchObject({ selfReported: true, verifiedBy: null });
    const v = await patch("hr", mineId, { verify: true });
    expect(v.body.verifiedBy).toBe(s.hr.userId);
  });

  it("training_transitions", async () => {
    const c = await assign("hr", [s.emp.outsider]);
    const id = c.body.created[0].id;
    const waive = await patch("employee", id, { status: "waived",
      waivedReason: "Exempt" });
    expect(waive.status).toBe(404);
    await must(patch("hr", id, { status: "cancelled" }), 200);
    const back = await patch("hr", id, { status: "in-progress" });
    expect(back.status).toBe(409);
    expect(back.body.error.code).toBe("ASSIGNMENT_TRANSITION");
  });

  it("training_employee_cannot_waive", async () => {
    const d = await must(hit(s.hr, "POST", "/v1/courses", { title: "Ethics",
      deliveryMode: "online" }), 201);
    const a = await must(hit(s.hr, "POST", "/v1/training-assignments",
      { courseId: d.id, employeeIds: [s.emp.report] }), 201);
    const r = await patch("employee", a.created[0].id, { status: "waived",
      waivedReason: "Exempt" });
    expect(r.status).toBe(403);
  });

  it("training_compliance_route", async () => {
    const r = await hit(s.hr, "GET", "/v1/training-compliance");
    expect(r.status, r.text).toBe(200);
    const row = (emp: string) => r.body.rows.find((x: { employee:
      { employeeId: string }; courseId: string }) =>
      x.employee.employeeId === emp && x.courseId === t.courseId);
    expect(row(s.emp.report)).toMatchObject({ status: "compliant",
      completedOn: "2026-03-01", validUntil: "2027-03-01" });
    expect(row(s.emp.report2).status).toBe("pending");
    expect(r.body.note).toBe(TRAINING_NOTE);
    const m = await hit(s.manager, "GET", "/v1/training-compliance");
    expect(m.status).toBe(200);
    expect(m.body.rows.every((x: { employee: { employeeId: string } }) =>
      [s.emp.manager, s.emp.report, s.emp.report2]
        .includes(x.employee.employeeId))).toBe(true);
    const e = await hit(s.employee, "GET", "/v1/training-compliance");
    expect(e.status).toBe(403);
  });

  it("training_retired_course_409", async () => {
    const d = await must(hit(s.hr, "POST", "/v1/courses", { title: "Old",
      deliveryMode: "online" }), 201);
    await must(hit(s.hr, "PATCH", `/v1/courses/${d.id}`,
      { status: "retired" }), 200);
    const r = await hit(s.hr, "POST", "/v1/training-assignments",
      { courseId: d.id, employeeIds: [s.emp.report] });
    expect(r.status).toBe(409);
    expect(r.body.error.code).toBe("COURSE_RETIRED");
  });
});
