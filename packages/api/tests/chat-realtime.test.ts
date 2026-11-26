import { describe, expect, it } from "vitest";
import { noopHub } from "../src/chat/hub";
import { channel, chat, post } from "./helpers/chat-world";
import { importWorld } from "./helpers/import-world";
import type { App } from "../src/http/context";

/** Opens the stream and collects its text until it closes. */
function openStream(app: App, token: string, companyId: string) {
  const res = Promise.resolve(app.request("/v1/chat/stream", { headers: {
    authorization: `Bearer ${token}`, "x-company-id": companyId } }));
  return res.then(async (r) => {
    const reader = r.body!.getReader();
    const dec = new TextDecoder();
    let text = "";
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return { status: r.status, type: r.headers
        .get("content-type"), text };
      text += dec.decode(value);
    }
  });
}

describe("chat real time", () => {
  it("a member's stream gets the cursor, never the text", async () => {
    const { ctx, s } = await importWorld("chrt",
      undefined);
    ctx.deps.streamLimits = { heartbeatMs: 50, maxMs: 1500 };
    const g = await channel(ctx, s, s.employee, "general");
    const dm = (await chat(ctx, s, s.employee, "POST", "/dms",
      { userId: s.manager.userId })).body.id as string;
    const mgr = openStream(ctx.app, s.manager.token, s.companyId);
    const own = openStream(ctx.app, s.owner.token, s.companyId);
    await new Promise((r) => setTimeout(r, 100));
    await post(ctx, s, s.employee, dm, "ZZSTREAM marker");
    await post(ctx, s, s.employee, g, "public note");
    const [m, o] = await Promise.all([mgr, own]);
    expect(m.status).toBe(200);
    expect(m.type).toContain("text/event-stream");
    expect(m.text).toMatch(/event: sync\ndata: \{"cursor":\d+\}/);
    expect(m.text).toContain(": ping");
    expect(m.text).not.toContain("ZZSTREAM");
    // The owner is not in the DM: only the public message's cursor.
    const cursors = [...o.text.matchAll(/"cursor":(\d+)/g)].length;
    expect(cursors).toBe(1);
    expect(o.text).not.toContain("ZZSTREAM");
  });

  it("with no hub, sync still returns the events", async () => {
    const { ctx, s } = await importWorld("chrt2");
    ctx.deps.realtime = noopHub();
    const g = await channel(ctx, s, s.employee, "general");
    await post(ctx, s, s.employee, g, "hello");
    const r = await chat(ctx, s, s.manager, "GET", "/sync?cursor=0");
    expect(r.body.events.some((e: { type: string }) => e.type ===
      "message")).toBe(true);
    expect(r.body.cursor).toBeGreaterThan(0);
  });

  it("the stream closes after maxMs", async () => {
    const { ctx, s } = await importWorld("chrt3");
    const t0 = Date.now();
    const r = await openStream(ctx.app, s.employee.token, s.companyId);
    expect(Date.now() - t0).toBeLessThan(5000);
    expect(r.text).toContain(": ping");
  });
});
