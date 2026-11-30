import { describe, expect, it } from "vitest";
import { memoryBlobStore } from "../src/storage/blob";
import {
  dispatch,
  enableWhatsApp,
  optIn,
  rowsOf,
  setPrefs,
} from "./helpers/channel-jobs";
import {
  HTML,
  inWorld,
  PNG,
  postInbound,
  postmarkPayload,
  SARA,
} from "./helpers/email-in";
import {
  EXPENSE_START,
  meal,
  setupExpenses,
  submitted,
} from "./helpers/expense-fixtures";
import { seedCompany } from "./helpers/seed";
import { call, makeApp } from "./helpers/test-app";

type Ctx = Awaited<ReturnType<typeof makeApp>>;

const counts = (ctx: Ctx, c: string, scope: string) => rowsOf<{
  key: string; count: number }>(ctx, c, `SELECT key, count FROM
  rate_counters WHERE scope = $1 ORDER BY key`, [scope]);

describe("rate counts survive a failed request (LEDGER 24ai)", () => {
  it("API key: a failing call still counts; counted once", async () => {
    const ctx = await makeApp();
    const s = await seedCompany(ctx, "rsk");
    const made = await call(ctx.app, s.owner.token, s.companyId, "POST",
      "/v1/api-keys", { name: "Sync", scopes: ["employees:read"] });
    const secret = made.body.secret as string;
    const ok = await call(ctx.app, secret, s.companyId, "GET",
      "/v1/employees");
    expect(ok.status).toBe(200);
    expect(await counts(ctx, s.companyId, "apikey"))
      .toEqual([expect.objectContaining({ count: 1 })]);
    // The handler fails (404, its transaction rolls back): counted.
    const bad = await call(ctx.app, secret, s.companyId, "GET",
      "/v1/employees/00000000-0000-4000-8000-000000000001");
    expect(bad.status).toBe(404);
    expect((await counts(ctx, s.companyId, "apikey"))[0]!.count).toBe(2);
  });

  it("inbound email: a failure after the count still counts", async () => {
    const mem = memoryBlobStore();
    let fail = true;
    const blobs = { ...mem, async put(k: string, b: Uint8Array) {
      if (fail) throw new Error("disk full");
      return mem.put(k, b);
    } };
    const w = await inWorld("rsi", await makeApp({ blobs }));
    const att = { name: "a.png", type: "image/png", bytes: PNG };
    const r = await postInbound(w.ctx, postmarkPayload({ from: SARA,
      hash: w.hash, id: "f1", atts: [att] }));
    expect(r.status).toBe(500);
    expect(await w.items()).toEqual([]);
    expect(await counts(w.ctx, w.s.companyId, "inbound"))
      .toEqual([expect.objectContaining({ key: "all", count: 1 })]);
    // The provider's retry works and counts once more (one attempt).
    fail = false;
    const again = await postInbound(w.ctx, postmarkPayload({ from: SARA,
      hash: w.hash, id: "f1", atts: [att] }));
    expect(again.status).toBe(200);
    expect((await counts(w.ctx, w.s.companyId, "inbound"))[0]!.count)
      .toBe(2);
    // A normal message counts exactly once, with no extra write.
    await postInbound(w.ctx, postmarkPayload({ from: SARA, hash: w.hash,
      id: "n1", atts: [{ name: "b.html", type: "text/html",
        bytes: HTML }] }));
    expect((await counts(w.ctx, w.s.companyId, "inbound"))[0]!.count)
      .toBe(3);
  });

  it("WhatsApp delivery: a failed send leaves the counts", async () => {
    const ctx = await makeApp({ start: EXPENSE_START });
    const s = await seedCompany(ctx, "rsw");
    const cats = await setupExpenses(ctx, s);
    await enableWhatsApp(ctx, s);
    await optIn(ctx, s, s.manager, "+971500000007");
    await setPrefs(ctx, s, s.manager, "approval-pending",
      { email: false, whatsapp: true });
    const before = await counts(ctx, s.companyId, "wa-user");
    await submitted(ctx, s.employee, s, [meal(cats, "30.00")]);
    const wa = ctx.deps.channels.whatsapp as unknown as
      { sendTemplate: (...a: unknown[]) => Promise<unknown> };
    const real = wa.sendTemplate;
    wa.sendTemplate = async () => { throw new Error("network down"); };
    await expect(dispatch(ctx)).rejects.toThrow("network down");
    wa.sendTemplate = real;
    const after = await counts(ctx, s.companyId, "wa-user");
    const n = (rs: { count: number }[]) => rs[0]?.count ?? 0;
    expect(n(after)).toBe(n(before) + 1);
    expect((await counts(ctx, s.companyId, "wa-company"))[0]!.count)
      .toBeGreaterThan(0);
  });
});
