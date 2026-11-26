import { MEETING_ROUTES } from "@payroll/contract";
import { beforeAll, describe, expect, it } from "vitest";
import { FAKE_API_BASE } from "./helpers/fake-channels";
import { summarisedWorld } from "./helpers/meeting-ai-summary";
import { call } from "./helpers/test-app";

/**
 * Review Focus 3. A sentinel sits in the title, a transcript segment,
 * a point and an item. Owner and hr are not in the meeting: every
 * meeting GET route answers 404 for them (or holds nothing of it), and
 * no audit row, log line, notice, task or calendar feed carries it.
 */
const SENTINEL = "zebra-quartz-7731";

describe("meeting content never leaks", () => {
  let w: Awaited<ReturnType<typeof summarisedWorld>>;
  let taskId = "";
  beforeAll(async () => {
    w = await summarisedWorld({ sentinel: SENTINEL });
    const c = await w.as("manager", "POST",
      `action-items/${w.itemIds[0]}/confirm`,
      { assigneeUserId: w.s.employee.userId });
    taskId = c.body.taskId;
  });

  const gets = MEETING_ROUTES.filter((r) => r.method === "GET");
  const path = (p: string) => p.replace("{id}", w.meetingId)
    .replace("{recordingId}", w.recordingId);
  const get = (who: "owner" | "hr" | "employee" | "manager", p: string) =>
    call(w.ctx.app, w.s[who].token, w.s.companyId, "GET", path(p));

  it("owner and hr: 404 on every meeting route, no sentinel", async () => {
    for (const r of gets) {
      for (const who of ["owner", "hr"] as const) {
        const res = await get(who, r.path);
        const want = r.path.includes("{id}") ? 404
          : r.roles.includes(who) ? 200 : 403;
        expect(res.status, `${r.id} ${who}`).toBe(want);
        expect(res.text.includes(SENTINEL), `${r.id} ${who}`).toBe(false);
      }
    }
  });

  it("the participant sees it where expected (not vacuous)", async () => {
    for (const p of ["/v1/meetings/{id}", "/v1/meetings",
      "/v1/meetings/{id}/transcript", "/v1/meetings/{id}/summary",
      "/v1/meetings/{id}/invite.ics"]) {
      const res = await get("employee", p);
      expect(res.status, p).toBe(200);
      expect(res.text, p).toContain(SENTINEL);
    }
  });

  it("no audit row, log line, notice, task or feed holds it", async () => {
    const audit = await w.rows<{ data: unknown; action: string }>(
      "SELECT action, data FROM audit_events");
    expect(audit.some((a) => a.action.startsWith("meeting."))).toBe(true);
    expect(JSON.stringify(audit)).not.toContain(SENTINEL);
    expect(JSON.stringify(w.ctx.logs)).not.toContain(SENTINEL);
    const notes = await w.rows("SELECT title, body FROM notifications");
    expect(notes.length).toBeGreaterThan(0);
    expect(JSON.stringify(notes)).not.toContain(SENTINEL);
    expect(JSON.stringify(w.ctx.fakes.outbox)).not.toContain(SENTINEL);
    const tasks = await w.rows("SELECT title, description FROM tasks");
    expect(tasks.length).toBe(1);
    expect(JSON.stringify(tasks)).not.toContain(SENTINEL);
    for (const who of ["hr", "employee"] as const) {
      const t = await get(who, `/v1/tasks/${taskId}`);
      expect(t.text).not.toContain(SENTINEL);
    }
    const f = await call(w.ctx.app, w.s.employee.token, w.s.companyId,
      "POST", "/v1/me/calendar-feeds", { scope: "my" });
    expect(f.status, f.text).toBe(201);
    const feed = await w.ctx.app.request(f.body.url
      .slice(FAKE_API_BASE.length));
    expect(feed.status).toBe(200);
    expect(await feed.text()).not.toContain(SENTINEL);
  });
});
