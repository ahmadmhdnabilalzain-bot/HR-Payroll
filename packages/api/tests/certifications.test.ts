import { describe, expect, it } from "vitest";
import { deriveExpiry, expiryState } from "../src/talent/cert-expiry";
import { seedCompany } from "./helpers/seed";
import { must, seedTraining, talentHit } from "./helpers/seed-talent";
import { keepSessions } from "./helpers/seed-time";
import { makeApp } from "./helpers/test-app";
import { addMember } from "./helpers/seed-hr";

describe("certifications", () => {
  it("cert_expiry_clamps_month_end (pure)", () => {
    expect(deriveExpiry("2026-01-31", 1)).toBe("2026-02-28");
    expect(deriveExpiry("2024-01-31", 1)).toBe("2024-02-29");
    expect(deriveExpiry("2026-01-31", null)).toBeNull();
    expect(expiryState("2026-03-31", "2026-03-01", 30)).toBe("due-soon");
    expect(expiryState("2026-03-31", "2026-02-28", 30)).toBe("valid");
    expect(expiryState("2026-03-31", "2026-04-01", 30)).toBe("expired");
    expect(expiryState(null, "2026-04-01", 30)).toBe("none");
  });

  it("cert routes: derived expiry, Dubai date, scope, leavers", async () => {
    // 20:30 UTC on 28 February is 00:30 on 1 March in Dubai.
    const ctx = await makeApp({ start: "2026-02-28T20:30:00.000Z" });
    const s = await seedCompany(ctx, "certs");
    const hit = talentHit(ctx, s);
    const t = await seedTraining(ctx, s);
    const once = await must(hit(s.hr, "POST", "/v1/courses", {
      title: "Ladder", deliveryMode: "online",
      certificateValidityMonths: 1 }), 201);
    const derived = await must(hit(s.employee, "POST", "/v1/certifications",
      { name: "Ladder", courseId: once.id, issuedOn: "2026-01-31" }), 201);
    expect(derived).toMatchObject({ expiresOn: "2026-02-28",
      expiryDerived: true });
    const due = await must(hit(s.employee, "POST", "/v1/certifications", {
      name: "First aid", issuedOn: "2025-03-31", expiresOn: "2026-03-31",
      certificateNumber: "FA 12/99-AB" }), 201);
    const alerts = await must(hit(s.employee, "GET",
      "/v1/certification-alerts"), 200);
    const a = alerts.items.find((x: { certificationId: string }) =>
      x.certificationId === due.id);
    expect(a).toMatchObject({ daysLeft: 30, state: "due-soon" });

    // cert_employee_self_only
    const other = await hit(s.employee, "POST", "/v1/certifications",
      { employeeId: s.emp.report2, name: "X", issuedOn: "2026-01-01" });
    expect(other.status).toBe(403);
    const mgr = await must(hit(s.manager, "GET",
      `/v1/certifications?employeeId=${s.emp.report}`), 200);
    expect(mgr.items.length).toBe(2);
    const outsider = await addMember(ctx, s, "out.cert@example.com",
      "employee", s.emp.outsider);
    const none = await must(hit(outsider, "GET", "/v1/certifications"), 200);
    expect(none.items).toEqual([]);

    // cert_alerts_exclude_leavers
    const gone = await must(hit(s.hr, "POST", "/v1/certifications", {
      employeeId: s.emp.report2, name: "Old", issuedOn: "2025-01-01",
      expiresOn: "2025-06-01" }), 201);
    const before = await must(hit(s.hr, "GET", "/v1/certification-alerts"),
      200);
    expect(before.items.map((x: { certificationId: string }) =>
      x.certificationId)).toContain(gone.id);
    await must(hit(s.hr, "PATCH", `/v1/employees/${s.emp.report2}`,
      { lastWorkingDate: "2026-02-01" }), 200);
    const after = await must(hit(s.hr, "GET", "/v1/certification-alerts"),
      200);
    expect(after.items.map((x: { certificationId: string }) =>
      x.certificationId)).not.toContain(gone.id);

    // cert_superseded_no_alert
    const sup = await hit(s.hr, "PATCH", `/v1/certifications/${due.id}`,
      { status: "superseded" });
    expect(sup.status, sup.text).toBe(200);
    const left = await must(hit(s.employee, "GET",
      "/v1/certification-alerts"), 200);
    expect(left.items.map((x: { certificationId: string }) =>
      x.certificationId)).not.toContain(due.id);
    const emp = await hit(s.employee, "PATCH",
      `/v1/certifications/${derived.id}`, { verify: true });
    expect(emp.status).toBe(403);

    // cert_alert_uses_dubai_date: 20:30 UTC on 31 March is 1 April.
    const late = await must(hit(s.employee, "POST", "/v1/certifications", {
      name: "Boat", issuedOn: "2025-03-31", expiresOn: "2026-03-31" }), 201);
    await keepSessions(ctx);
    ctx.clock.now = new Date("2026-03-31T20:30:00.000Z");
    const april = await must(hit(s.employee, "GET",
      "/v1/certification-alerts"), 200);
    expect(april.items.find((x: { certificationId: string }) =>
      x.certificationId === late.id).state).toBe("expired");

    // cert_number_not_audited
    const audit = await ctx.deps.db.query("SELECT data FROM audit_events");
    expect(JSON.stringify(audit)).not.toContain("FA 12/99-AB");
    expect(t.courseId).toBeDefined();
  });
});
