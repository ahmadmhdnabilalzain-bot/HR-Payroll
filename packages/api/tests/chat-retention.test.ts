import { describe, expect, it } from "vitest";
import { chatRetentionJob } from "../src/chat/retention";
import { withTenant } from "../src/db/tenant";
import { channel, chat, chatWorld, post } from "./helpers/chat-world";
import { sql } from "./helpers/import-world";

const DAY = 86400000;

describe("chat retention", () => {
  it("purges old messages without open reports", async () => {
    const { ctx, s } = await chatWorld("chret");
    const cur = await chat(ctx, s, s.owner, "GET", "/settings");
    const bad = await chat(ctx, s, s.owner, "PUT", "/settings", {
      enabled: true, allowDms: true, retentionDays: 10,
      version: cur.body.version });
    expect(bad.status).toBe(400);
    await chat(ctx, s, s.owner, "PUT", "/settings", { enabled: true,
      allowDms: true, retentionDays: 30, version: cur.body.version });
    const g = await channel(ctx, s, s.employee, "general");
    const old = await post(ctx, s, s.employee, g, "old one");
    const held = await post(ctx, s, s.employee, g, "old reported");
    await chat(ctx, s, s.manager, "POST", `/messages/${held.id}/report`,
      { reason: "Check this" });
    const recent = await post(ctx, s, s.employee, g, "recent");
    // Age the first two by 31 days and the last by 29.
    const ago = (d: number) => new Date(ctx.clock.now.getTime() - d * DAY)
      .toISOString();
    await sql(ctx, s.companyId, `UPDATE chat_messages SET created_at = $2
      WHERE id = ANY($1::uuid[])`, [`{${old.id},${held.id}}`, ago(31)]);
    await sql(ctx, s.companyId, `UPDATE chat_messages SET created_at = $2
      WHERE id = $1`, [recent.id, ago(29)]);
    const enter = ((t, fn) => withTenant(ctx.deps.db, t, fn)) as
      Parameters<typeof chatRetentionJob>[0];
    const r = await chatRetentionJob(enter, ctx.deps);
    expect(r.purged).toBe(1);
    const rows = await sql(ctx, s.companyId,
      "SELECT id, state FROM chat_messages ORDER BY seq");
    const state = Object.fromEntries(rows.map((x) => [x.id, x.state]));
    expect(state[old.id]).toBe("purged");
    expect(state[held.id]).toBe("visible");
    expect(state[recent.id]).toBe("visible");
    const a = await sql(ctx, s.companyId, `SELECT data FROM audit_events
      WHERE action = 'chat.purged'`);
    expect(a[0]!.data).toEqual({ count: 1 });
  });
});
