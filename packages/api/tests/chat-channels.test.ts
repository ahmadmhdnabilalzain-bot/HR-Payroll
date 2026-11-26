import { beforeAll, describe, expect, it } from "vitest";
import { channel, chat, chatWorld, post, type Ctx } from
  "./helpers/chat-world";
import type { Seeded } from "./helpers/seed";

describe("chat channels", () => {
  let ctx: Ctx;
  let s: Seeded;
  beforeAll(async () => {
    ({ ctx, s } = await chatWorld("chch"));
  });

  it("public channels: listed and read without joining", async () => {
    const id = await channel(ctx, s, s.employee, "general");
    const list = await chat(ctx, s, s.manager, "GET", "/channels");
    expect(list.body.items.map((c: { id: string }) => c.id)).toContain(id);
    expect((await chat(ctx, s, s.manager, "GET", `/channels/${id}`))
      .body.isMember).toBe(false);
    const dup = await chat(ctx, s, s.manager, "POST", "/channels",
      { kind: "public", name: "general" });
    expect(dup.body.error.code).toBe("CHANNEL_NAME_TAKEN");
  });

  it("private channels are 404 for non-members", async () => {
    const id = await channel(ctx, s, s.employee, "secret", "private");
    for (const p of [`/channels/${id}`, `/channels/${id}/messages`]) {
      expect((await chat(ctx, s, s.manager, "GET", p)).status).toBe(404);
    }
  });

  it("DMs: one per pair; can be switched off", async () => {
    const a = await chat(ctx, s, s.employee, "POST", "/dms",
      { userId: s.manager.userId });
    const b = await chat(ctx, s, s.manager, "POST", "/dms",
      { userId: s.employee.userId });
    expect(a.status).toBe(200);
    expect(b.body.id).toBe(a.body.id);
    const cur = await chat(ctx, s, s.owner, "GET", "/settings");
    await chat(ctx, s, s.owner, "PUT", "/settings", { enabled: true,
      allowDms: false, retentionDays: null, version: cur.body.version });
    const off = await chat(ctx, s, s.employee, "POST", "/dms",
      { userId: s.hr.userId });
    expect(off.body.error.code).toBe("DMS_DISABLED");
  });

  it("archived channels refuse posts", async () => {
    const id = await channel(ctx, s, s.employee, "old");
    await post(ctx, s, s.employee, id, "before");
    await chat(ctx, s, s.employee, "PATCH", `/channels/${id}`,
      { archived: true });
    const r = await chat(ctx, s, s.employee, "POST",
      `/channels/${id}/messages`, { body: "after", clientId: "z1" });
    expect(r.body.error.code).toBe("CHANNEL_ARCHIVED");
  });

  it("members can be added and removed; leaving ends reading", async () => {
    const id = await channel(ctx, s, s.employee, "team", "private");
    await chat(ctx, s, s.employee, "POST", `/channels/${id}/members`,
      { userIds: [s.manager.userId] });
    expect((await chat(ctx, s, s.manager, "GET", `/channels/${id}`))
      .status).toBe(200);
    await chat(ctx, s, s.manager, "POST", `/channels/${id}/leave`);
    expect((await chat(ctx, s, s.manager, "GET", `/channels/${id}`))
      .status).toBe(404);
  });
});
