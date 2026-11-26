import { beforeAll, describe, expect, it } from "vitest";
import { channel, chat, chatWorld, post, type Ctx } from
  "./helpers/chat-world";
import { sql } from "./helpers/import-world";
import type { Seeded } from "./helpers/seed";

describe("chat moderation", () => {
  let ctx: Ctx;
  let s: Seeded;
  beforeAll(async () => {
    ({ ctx, s } = await chatWorld("chmod"));
  });

  it("report keeps the original; hr hides; audited listing", async () => {
    const g = await channel(ctx, s, s.employee, "general");
    const m = await post(ctx, s, s.employee, g, "original words");
    const rep = await chat(ctx, s, s.manager, "POST",
      `/messages/${m.id}/report`, { reason: "Rude words" });
    expect(rep.status, rep.text).toBe(201);
    await chat(ctx, s, s.employee, "PATCH", `/messages/${m.id}`,
      { body: "changed words" });
    const list = await chat(ctx, s, s.hr, "GET", "/moderation");
    expect(list.body.items[0].snapshot).toBe("original words");
    expect((await chat(ctx, s, s.employee, "GET", "/moderation")).status)
      .toBe(403);
    const viewed = await sql(ctx, s.companyId, `SELECT 1 FROM audit_events
      WHERE action = 'chat.reports-viewed'`);
    expect(viewed.length).toBe(1);
    const h = await chat(ctx, s, s.hr, "POST", `/messages/${m.id}/hide`,
      { reason: "Breaks rules" });
    expect(h.body).toMatchObject({ state: "hidden", body: null });
    const seen = await chat(ctx, s, s.manager, "GET",
      `/channels/${g}/messages`);
    expect(seen.body.items[0]).toMatchObject({ state: "hidden", body: null });
    const [r] = await sql(ctx, s.companyId,
      "SELECT status FROM chat_reports WHERE id = $1", [rep.body.id]);
    expect(r!.status).toBe("hidden");
  });

  it("hide_reported_dm", async () => {
    const dm = (await chat(ctx, s, s.employee, "POST", "/dms",
      { userId: s.manager.userId })).body.id as string;
    const reported = await post(ctx, s, s.employee, dm, "bad dm");
    const other = await post(ctx, s, s.employee, dm, "fine dm");
    await chat(ctx, s, s.manager, "POST", `/messages/${reported.id}/report`,
      { reason: "Harassment" });
    const ok = await chat(ctx, s, s.hr, "POST",
      `/messages/${reported.id}/hide`, { reason: "Confirmed" });
    expect(ok.status).toBe(200);
    const no = await chat(ctx, s, s.hr, "POST", `/messages/${other.id}/hide`,
      { reason: "Curious" });
    expect(no.status).toBe(404);
  });
});
