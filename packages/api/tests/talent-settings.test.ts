import { TALENT_DEFAULTS, TALENT_DEFAULTS_NOTE } from "@payroll/contract";
import { beforeAll, describe, expect, it } from "vitest";
import { talentAudit } from "../src/talent/audit";
import { seedCompany, type Seeded } from "./helpers/seed";
import { FIVE_LEVELS, talentHit } from "./helpers/seed-talent";
import { makeApp } from "./helpers/test-app";

type Ctx = Awaited<ReturnType<typeof makeApp>>;
let ctx: Ctx;
let s: Seeded;
let hit: ReturnType<typeof talentHit>;

beforeAll(async () => {
  ctx = await makeApp();
  s = await seedCompany(ctx, "tset");
  hit = talentHit(ctx, s);
});

const body = (version: number, extra: Record<string, unknown> = {}) =>
  ({ ...TALENT_DEFAULTS, version, ...extra });

async function auditData(action: string) {
  return ctx.deps.db.query<{ data: Record<string, unknown> }>(
    "SELECT data FROM audit_events WHERE action = $1 ORDER BY seq",
    [action]);
}

describe("talent settings", () => {
  it("settings_defaults_version_0", async () => {
    const r = await hit(s.hr, "GET", "/v1/talent-settings");
    expect(r.status, r.text).toBe(200);
    expect(r.body).toEqual({ ...TALENT_DEFAULTS, version: 0,
      note: TALENT_DEFAULTS_NOTE });
  });

  it("settings_put_owner_only", async () => {
    const no = await hit(s.hr, "PUT", "/v1/talent-settings", body(0));
    expect(no.status).toBe(403);
    expect(no.body.error.code).toBe("FORBIDDEN");
    const ok = await hit(s.owner, "PUT", "/v1/talent-settings",
      body(0, { surveyMinGroupSize: 6 }));
    expect(ok.status, ok.text).toBe(200);
    expect(ok.body.version).toBe(1);
    const stale = await hit(s.owner, "PUT", "/v1/talent-settings",
      body(0));
    expect(stale.status).toBe(409);
    expect(stale.body.error.code).toBe("SETTINGS_VERSION_CONFLICT");
  });

  it("settings_audit_names_fields_only", async () => {
    const rows = await auditData("talent.settings.updated");
    expect(rows.at(-1)?.data).toEqual({ changed: ["surveyMinGroupSize"] });
    await expect(talentAudit(ctx.deps.db, { companyId: s.companyId,
      at: ctx.clock.now.toISOString(), actorUserId: s.owner.userId,
      action: "talent.test", entityType: "x", entityId: null,
      data: { rating: 3 } })).rejects.toMatchObject(
      { code: "AUDIT_SENSITIVE_DATA" });
  });

  it("scale_create_and_in_use", async () => {
    const c = await hit(s.hr, "POST", "/v1/rating-scales",
      { name: "Skills", levels: FIVE_LEVELS });
    expect(c.status, c.text).toBe(201);
    expect(c.body.inUse).toBe(false);
    const list = await hit(s.employee, "GET", "/v1/rating-scales");
    expect(list.status).toBe(200);
    expect(list.body.items.map((x: { id: string }) => x.id))
      .toContain(c.body.id);
    const cur = await hit(s.owner, "GET", "/v1/talent-settings");
    const put = await hit(s.owner, "PUT", "/v1/talent-settings",
      { ...body(cur.body.version, { surveyMinGroupSize: 6 }),
        skillScaleId: c.body.id });
    expect(put.status, put.text).toBe(200);
    const after = await hit(s.hr, "GET", "/v1/rating-scales");
    const mine = after.body.items.find((x: { id: string }) =>
      x.id === c.body.id);
    expect(mine.inUse).toBe(true);
    const rows = await auditData("talent.settings.updated");
    expect(rows.at(-1)?.data).toEqual({ changed: ["skillScaleId"] });
  });

  it("scale_retired_cannot_be_skill_scale", async () => {
    const c = await hit(s.hr, "POST", "/v1/rating-scales",
      { name: "Old", levels: FIVE_LEVELS.slice(0, 3) });
    const r = await hit(s.hr, "PATCH", `/v1/rating-scales/${c.body.id}`,
      { status: "retired" });
    expect(r.status, r.text).toBe(200);
    expect(r.body.status).toBe("retired");
    const cur = await hit(s.owner, "GET", "/v1/talent-settings");
    const put = await hit(s.owner, "PUT", "/v1/talent-settings",
      { ...cur.body, note: undefined, skillScaleId: c.body.id });
    expect(put.status).toBe(404);
    expect(put.body.error.code).toBe("NOT_FOUND");
  });

  it("scale_update_audit_names_fields", async () => {
    const c = await hit(s.hr, "POST", "/v1/rating-scales",
      { name: "Renamed", levels: FIVE_LEVELS });
    await hit(s.hr, "PATCH", `/v1/rating-scales/${c.body.id}`,
      { name: "Renamed twice" });
    const rows = await auditData("rating.scale.updated");
    expect(rows.at(-1)?.data).toEqual({ changed: ["name"] });
  });
});
