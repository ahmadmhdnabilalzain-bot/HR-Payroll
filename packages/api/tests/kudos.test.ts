import { Kudos } from "@payroll/contract";
import { beforeAll, describe, expect, it } from "vitest";
import { seedCompany, type Seeded, type SeedUser } from "./helpers/seed";
import { must, talentHit } from "./helpers/seed-talent";
import { makeApp } from "./helpers/test-app";
import { TALENT_DEFAULTS } from "@payroll/contract";

let ctx: Awaited<ReturnType<typeof makeApp>>;
let s: Seeded;
let hit: ReturnType<typeof talentHit>;
let firstId = "";

const post = (u: SeedUser, body: unknown) => hit(u, "POST", "/v1/kudos",
  body);

beforeAll(async () => {
  ctx = await makeApp();
  s = await seedCompany(ctx, "kudos");
  hit = talentHit(ctx, s);
  await must(hit(s.owner, "PUT", "/v1/talent-settings", { ...TALENT_DEFAULTS,
    version: 0, companyValues: ["Ownership"] }), 200);
});

describe("kudos feed", () => {
  it("kudos_post_and_feed", async () => {
    const r = await post(s.employee, { recipientEmployeeIds:
      [s.emp.manager], message: "KUDOS-MESSAGE thanks", value: "Ownership" });
    expect(r.status, r.text).toBe(201);
    firstId = r.body.id;
    expect(r.body.recipients[0].employeeId).toBe(s.emp.manager);
    for (const u of [s.owner, s.hr, s.manager, s.employee]) {
      const f = await must(hit(u, "GET", "/v1/kudos"), 200);
      expect(f.items.map((k: { id: string }) => k.id)).toContain(firstId);
    }
  });

  it("kudos_self_422", async () => {
    const r = await post(s.employee, { recipientEmployeeIds:
      [s.emp.report], message: "me" });
    expect(r.body.error.code).toBe("KUDOS_SELF");
  });

  it("kudos_unknown_value_422", async () => {
    const r = await post(s.employee, { recipientEmployeeIds:
      [s.emp.manager], message: "x", value: "Speed" });
    expect(r.body.error.code).toBe("KUDOS_VALUE_UNKNOWN");
  });

  it("kudos_leaver_recipient_422", async () => {
    await must(hit(s.hr, "PATCH", `/v1/employees/${s.emp.outsider}`,
      { lastWorkingDate: "2026-02-01" }), 200);
    const r = await post(s.employee, { recipientEmployeeIds:
      [s.emp.outsider], message: "bye" });
    expect(r.status).toBe(422);
    expect(r.body.error.code).toBe("KUDOS_RECIPIENT_INVALID");
    expect(r.body.error.detail.employeeIds).toEqual([s.emp.outsider]);
  });

  it("kudos_paging", async () => {
    for (let i = 0; i < 24; i++) {
      await must(post(s.manager, { recipientEmployeeIds: [s.emp.report],
        message: `n${i}` }), 201);
    }
    const a = await must(hit(s.employee, "GET", "/v1/kudos"), 200);
    expect(a.items.length).toBe(20);
    expect(a.nextCursor).not.toBeNull();
    const b = await must(hit(s.employee, "GET",
      `/v1/kudos?cursor=${encodeURIComponent(a.nextCursor)}`), 200);
    expect(b.items.length).toBe(5);
    expect(b.nextCursor).toBeNull();
    const ids = [...a.items, ...b.items].map((k: { id: string }) => k.id);
    expect(new Set(ids).size).toBe(25);
    const mine = await must(hit(s.employee, "GET",
      `/v1/kudos?recipientEmployeeId=${s.emp.manager}`), 200);
    expect(mine.items.map((k: { id: string }) => k.id)).toEqual([firstId]);
  });

  it("kudos_hide", async () => {
    const r = await hit(s.hr, "POST", `/v1/kudos/${firstId}/hide`,
      { reason: "HIDE-REASON off topic" });
    expect(r.status, r.text).toBe(200);
    const e = await must(hit(s.employee, "GET",
      `/v1/kudos?recipientEmployeeId=${s.emp.manager}`), 200);
    expect(e.items).toEqual([]);
    const o = await must(hit(s.owner, "GET",
      `/v1/kudos?recipientEmployeeId=${s.emp.manager}`), 200);
    expect(o.items[0]).toMatchObject({ status: "hidden",
      hiddenReason: "HIDE-REASON off topic" });
    const no = await hit(s.manager, "POST", `/v1/kudos/${firstId}/hide`,
      { reason: "again" });
    expect(no.status).toBe(403);
    const audit = await ctx.deps.db.query(
      "SELECT data FROM audit_events WHERE action LIKE 'kudos.%'");
    expect(JSON.stringify(audit)).not.toMatch(/HIDE-REASON|KUDOS-MESSAGE/);
  });

  it("kudos_no_money_fields", () => {
    expect(Object.keys(Kudos.shape).filter((k) =>
      /amount|points|bonus/i.test(k))).toEqual([]);
  });
});
