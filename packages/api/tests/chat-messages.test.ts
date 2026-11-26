import { beforeAll, describe, expect, it } from "vitest";
import { channel, chat, chatWorld, post, type Ctx } from
  "./helpers/chat-world";
import { sql } from "./helpers/import-world";
import type { Seeded } from "./helpers/seed";
import { call, callBytes, fakePdf, upload } from "./helpers/test-app";

describe("chat messages", () => {
  let ctx: Ctx;
  let s: Seeded;
  let general = "";
  beforeAll(async () => {
    ({ ctx, s } = await chatWorld("chmsg"));
    general = await channel(ctx, s, s.employee, "general");
    await chat(ctx, s, s.manager, "POST", `/channels/${general}/join`);
  });

  it("post_and_list", async () => {
    const m = await post(ctx, s, s.employee, general, "ZZBODY one");
    expect(m.seq).toBeGreaterThan(0);
    const l = await chat(ctx, s, s.manager, "GET",
      `/channels/${general}/messages`);
    expect(l.body.items.map((x: { id: string }) => x.id)).toContain(m.id);
    const rows = await sql(ctx, s.companyId,
      "SELECT body_enc FROM chat_messages WHERE id = $1", [m.id]);
    expect(rows[0]!.body_enc).not.toContain("ZZBODY");
  });

  it("client_id_once", async () => {
    const send = () => chat(ctx, s, s.employee, "POST",
      `/channels/${general}/messages`, { body: "once", clientId: "same-1" });
    const a = await send();
    const b = await send();
    expect([a.status, b.status]).toEqual([201, 200]);
    expect(b.body.id).toBe(a.body.id);
  });

  it("mentions_notify_without_body", async () => {
    const m = await post(ctx, s, s.employee, general,
      `ZZSECRET hi <@${s.manager.userId}> and <@${s.hr.userId}>`);
    expect(m.mentions).toEqual([s.manager.userId]);
    const inbox = await call(ctx.app, s.manager.token, s.companyId, "GET",
      "/v1/me/notifications");
    expect(inbox.text).toContain("mentioned you");
    expect(inbox.text).not.toContain("ZZSECRET");
    expect(JSON.stringify(ctx.fakes)).not.toContain("ZZSECRET");
  });

  it("edit_delete_rules", async () => {
    const m = await post(ctx, s, s.employee, general, "mine");
    const other = await chat(ctx, s, s.manager, "PATCH", `/messages/${m.id}`,
      { body: "x" });
    expect(other.body.error.code).toBe("FORBIDDEN");
    const e = await chat(ctx, s, s.employee, "PATCH", `/messages/${m.id}`,
      { body: "edited" });
    expect(e.body).toMatchObject({ state: "edited", body: "edited" });
    const d = await chat(ctx, s, s.employee, "POST",
      `/messages/${m.id}/delete`);
    expect(d.body).toMatchObject({ state: "deleted", body: null });
    const rows = await sql(ctx, s.companyId,
      "SELECT body_enc FROM chat_messages WHERE id = $1", [m.id]);
    expect(rows[0]!.body_enc).toBeNull();
  });

  it("library_file_audience", async () => {
    const d1 = (await call(ctx.app, s.hr.token, s.companyId, "POST",
      "/v1/departments", { name: "D1" })).body.id;
    await call(ctx.app, s.hr.token, s.companyId, "PATCH",
      `/v1/employees/${s.emp.report}`, { departmentId: d1 });
    const f = await upload(ctx.app, s.hr.token, s.companyId, "h.pdf",
      fakePdf("doc"));
    const doc = await call(ctx.app, s.hr.token, s.companyId, "POST",
      "/v1/library", { title: "D1 rules", category: "policy", fileId: f.id,
        requiresAck: false, audience: { allStaff: false,
          departmentIds: [d1], employeeIds: [], roles: [] } });
    expect(doc.status, doc.text).toBe(201);
    const pair = await channel(ctx, s, s.employee, "lib", "private",
      [s.manager.userId]);
    const r = await chat(ctx, s, s.employee, "POST",
      `/channels/${pair}/messages`, { body: "see", clientId: "lib-1",
        files: [{ kind: "library", documentId: doc.body.id }] });
    expect(r.status).toBe(422);
    expect(r.body.error.code).toBe("CHAT_FILE_AUDIENCE");
  });

  it("rate_limit", async () => {
    const id = await channel(ctx, s, s.hr, "busy");
    for (let i = 0; i < 30; i++) await post(ctx, s, s.hr, id, `m${i}`);
    const r = await chat(ctx, s, s.hr, "POST", `/channels/${id}/messages`,
      { body: "too many", clientId: "over" });
    expect(r.status).toBe(429);
    expect(r.body.error.code).toBe("RATE_LIMITED");
  });

  it("private_chat_closed_to_admins", async () => {
    const dm = (await chat(ctx, s, s.employee, "POST", "/dms",
      { userId: s.manager.userId })).body.id as string;
    const priv = await channel(ctx, s, s.employee, "pair", "private",
      [s.manager.userId]);
    const f = await upload(ctx.app, s.employee.token, s.companyId, "a.pdf",
      fakePdf("ZZFILE"));
    const m = await post(ctx, s, s.employee, dm, "ZZDM text",
      { files: [{ kind: "upload", fileId: f.id }] });
    await post(ctx, s, s.employee, priv, "ZZPRIV text");
    for (const who of [s.owner, s.hr]) {
      for (const id of [dm, priv]) {
        expect((await chat(ctx, s, who, "GET", `/channels/${id}`)).status)
          .toBe(404);
        expect((await chat(ctx, s, who, "GET", `/channels/${id}/messages`))
          .status).toBe(404);
        expect((await chat(ctx, s, who, "POST", `/channels/${id}/messages`,
          { body: "x", clientId: "adm" })).status).toBe(404);
      }
      const file = await callBytes(ctx.app, who.token, s.companyId,
        `/v1/chat/messages/${m.id}/files/${f.id}`);
      expect(file.status).toBe(404);
      const sync = await chat(ctx, s, who, "GET", "/sync?cursor=0");
      const chans = sync.body.events.map((e: { channelId: string }) =>
        e.channelId);
      expect(chans).not.toContain(dm);
      expect(chans).not.toContain(priv);
    }
    const mine = await callBytes(ctx.app, s.manager.token, s.companyId,
      `/v1/chat/messages/${m.id}/files/${f.id}`);
    expect(mine.status).toBe(200);
  });
});
