import { beforeAll, describe, expect, it } from "vitest";
import { seedCompany, type Seeded } from "./helpers/seed";
import { call, makeApp } from "./helpers/test-app";

type Ctx = Awaited<ReturnType<typeof makeApp>>;
type Row = { id: string; startedAt: string };
const P = "/v1/attendance/readers";
const DEV = { code: "DEMO-RD-01", site: "Head office", kind: "face" };
const RAW = "DEMO-RD-01,,2026-03-02T12:05:00,in";

/**
 * The reader lists are bounded: `limit` (default 50, most 200) and an
 * `after` cursor, as the ledger lists are. Error rows never carry a raw
 * line or a person code, and a row stored with one is read without it.
 */
describe("reader lists are paged and hold no raw lines", () => {
  let ctx: Ctx;
  let s: Seeded;
  const as = (method: string, path: string, body?: unknown) =>
    call(ctx.app, s.hr.token, s.companyId, method, path, body);

  beforeAll(async () => {
    ctx = await makeApp({ start: "2026-03-02T04:20:00.000Z" });
    s = await seedCompany(ctx, "page");
    await as("POST", `${P}/devices`, DEV);
    await as("POST", `${P}/devices`, { code: "DEMO-RD-02", site: "Gate",
      kind: "card" });
    // 51 runs, one minute apart, all in the one device's log.
    await ctx.deps.db.query(
      `INSERT INTO device_sync_runs (id, company_id, device_code, connector,
         status, failure, attempt, cursor_before, cursor_after, until_at,
         pulled, matched, unmatched, duplicates, errors, started_at,
         created_by)
       SELECT gen_random_uuid(), $1, 'DEMO-RD-01', 'demo-reader', 'ok',
         NULL, 1, NULL, NULL, $2::timestamptz, 0, 0, 0, 0, '[]'::jsonb,
         $2::timestamptz + (g * interval '1 minute'), $3
       FROM generate_series(1, 51) g`,
      [s.companyId, "2026-03-02T00:00:00.000Z", s.owner.userId]);
  });

  it("a page holds 50 by default, and says when more exist", async () => {
    const r = await as("GET", `${P}/sync-runs`);
    expect(r.status, r.text).toBe(200);
    expect(r.body.items.length).toBe(50);
    expect(r.body.truncated).toBe(true);
    expect(typeof r.body.next).toBe("string");
  });

  it("the cursor walks every run once, newest first", async () => {
    const seen: Row[] = [];
    let after: string | null = null;
    for (let i = 0; i < 10; i += 1) {
      const q = after === null ? "" :
        `&after=${encodeURIComponent(after)}`;
      const r = await as("GET", `${P}/sync-runs?limit=20${q}`);
      expect(r.status, r.text).toBe(200);
      seen.push(...r.body.items.map((x: { id: string; startedAt: string }) =>
        ({ id: x.id, startedAt: x.startedAt })));
      if (!r.body.truncated) {
        expect(r.body.next).toBeNull();
        break;
      }
      after = r.body.next;
    }
    expect(seen.length).toBe(51);
    expect(new Set(seen.map((x) => x.id)).size).toBe(51);
    const times = seen.map((x) => x.startedAt);
    expect([...times].sort().reverse()).toEqual(times);
  });

  it("limit is at least 1 and at most 200", async () => {
    expect((await as("GET", `${P}/sync-runs?limit=0`)).status).toBe(400);
    expect((await as("GET", `${P}/sync-runs?limit=201`)).status).toBe(400);
    const max = await as("GET", `${P}/sync-runs?limit=200`);
    expect(max.body.items.length).toBe(51);
    expect(max.body.truncated).toBe(false);
  });

  it("a bad cursor is refused, not read", async () => {
    const r = await as("GET", `${P}/sync-runs?after=nonsense`);
    expect(r.status).toBe(400);
  });

  it("the device list pages in code order", async () => {
    const one = await as("GET", `${P}/devices?limit=1`);
    expect(one.body.items.map((x: { code: string }) => x.code))
      .toEqual(["DEMO-RD-01"]);
    expect(one.body.truncated).toBe(true);
    const two = await as("GET",
      `${P}/devices?limit=1&after=DEMO-RD-01`);
    expect(two.body.items.map((x: { code: string }) => x.code))
      .toEqual(["DEMO-RD-02"]);
    expect(two.body).toMatchObject({ truncated: false, next: null });
  });

  it("a stored row holding a raw line is read without it", async () => {
    const [legacy] = await ctx.deps.db.query<{ id: string }>(
      `INSERT INTO device_sync_runs (id, company_id, device_code, connector,
         status, failure, attempt, cursor_before, cursor_after, until_at,
         pulled, matched, unmatched, duplicates, errors, started_at,
         created_by)
       VALUES (gen_random_uuid(), $1, 'DEMO-RD-01', 'demo-reader', 'ok',
         NULL, 1, NULL, NULL, '2026-03-03T00:00:00Z', 1, 0, 0, 0,
         $2::jsonb, '2026-03-03T00:00:00Z', $3)
       RETURNING id`,
      [s.companyId, JSON.stringify([{ index: 2, problem: "person",
        raw: RAW }]), s.owner.userId]);
    const r = await as("GET", `${P}/sync-runs?limit=1`);
    expect(r.body.items[0].id).toBe(legacy!.id);
    expect(r.body.items[0].errors).toEqual([{ index: 2,
      problem: "person" }]);
    expect(JSON.stringify(r.body)).not.toContain("raw");
    expect(JSON.stringify(r.body)).not.toContain("DEMO-RD-01,");
  });

  it("a live sync answers with line places and problems, no raw line",
    async () => {
      // 13:00 in Dubai: the garbled 12:05 line is inside the run.
      ctx.clock.now = new Date("2026-03-02T09:00:00.000Z");
      await ctx.deps.db.query(
        "UPDATE sessions SET expires_at = expires_at + interval '1 day'");
      const r = await as("POST", `${P}/sync`, { deviceCode: "DEMO-RD-01" });
      expect(r.status, r.text).toBe(201);
      expect(r.body.errors.length).toBeGreaterThan(0);
      for (const e of r.body.errors) {
        expect(Object.keys(e).sort()).toEqual(["index", "problem"]);
      }
      expect(r.text).not.toContain(RAW);
      const all = await as("GET", `${P}/sync-runs?limit=200`);
      expect(all.text).not.toContain('"raw"');
    });
});
