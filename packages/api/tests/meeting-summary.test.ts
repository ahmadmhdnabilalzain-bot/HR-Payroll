import { describe, expect, it } from "vitest";
import { runExtractions } from "../src/meetings/summarise";
import { transcribedWorld } from "./helpers/meeting-ai";
import { MEETING_TITLE } from "./helpers/seed-meetings";

const GOOD = JSON.stringify({
  points: [{ text: "Budget due Thursday", quote: "send the budget by " +
    "Thursday", segmentFrom: 0, segmentTo: 0 }],
  actions: [
    { text: "Send the budget", quote: "send the budget by Thursday",
      segmentFrom: 0, segmentTo: 0, suggestedAssignee: null,
      suggestedDue: "Thursday" },
    { text: "Report is not sent this week", quote: "send the report",
      segmentFrom: 1, segmentTo: 1, suggestedAssignee: null,
      suggestedDue: null },
    { text: "Book the room", quote: "book the room", segmentFrom: 2,
      segmentTo: 2, suggestedAssignee: null, suggestedDue: null }],
});
const BAD = JSON.stringify({ points: [], actions: [{ text: "x",
  quote: "made up words", segmentFrom: 0, segmentTo: 0,
  suggestedAssignee: null, suggestedDue: null }] });

async function world() {
  const w = await transcribedWorld();
  const req = () => w.as("manager", "POST", "summary");
  return { ...w, req };
}

describe("meeting summaries", () => {
  it("summary_job_proposes_only", async () => {
    const w = await world();
    w.meet.language.script(GOOD);
    const r = await w.req();
    expect(r.status, r.text).toBe(201);
    expect(r.body.status).toBe("queued");
    expect(await runExtractions(w.enter, w.jobDeps))
      .toEqual({ done: 1, failed: 0, retried: 0 });
    const g = await w.as("employee", "GET", "summary");
    expect(g.body.status).toBe("done");
    expect(g.body.points.length).toBe(1);
    expect(g.body.items.length).toBe(3);
    for (const i of g.body.items) {
      expect(i.status).toBe("proposed");
      expect(i.assigneeUserId).toBeNull();
      expect(i.taskId).toBeNull();
    }
    expect(g.body.items[1].evidence.segmentText)
      .toContain("will not send the report");
    expect(g.body.items[0].suggestedDue).toBe("Thursday");
    const tasks = await w.as("owner", "GET", "/v1/tasks");
    expect(tasks.body.items).toEqual([]);
    for (const who of ["manager", "employee"] as const) {
      const n = await w.as(who, "GET", "/v1/me/notifications");
      const ready = n.body.items.filter((x: { kind: string }) =>
        x.kind === "meeting-items-ready");
      expect(ready.length, who).toBe(1);
      expect(JSON.stringify(ready)).not.toContain(MEETING_TITLE);
      expect(JSON.stringify(ready)).not.toContain("budget");
    }
    expect(await w.actions("meeting.summary-completed")).toEqual([
      { data: { pointCount: 1, actionItemCount: 3, rejectedCount: 0 } }]);
  });

  it("no participant name or email reaches the model", async () => {
    // The seeded people are called "manager" and "employee".
    const w = await transcribedWorld({ segments: [{ startMs: 0,
      endMs: 2000, speakerLabel: null, language: "en",
      text: "Manager will mail emp.room@example.com and call " +
        "050 111 2233 about the employee review" }] });
    w.meet.language.script(JSON.stringify({ points: [], actions: [{
      text: "Mail [P1]", quote: "will mail [E1]", segmentFrom: 0,
      segmentTo: 0, suggestedAssignee: "[P2]", suggestedDue: null }] }));
    await w.as("manager", "POST", "summary");
    await runExtractions(w.enter, w.jobDeps);
    const sent = w.meet.language.prompts.join("\n");
    const users = await w.rows<{ display_name: string; email: string }>(
      "SELECT display_name, email FROM users WHERE id = ANY ($1::uuid[])",
      [`{${w.s.manager.userId},${w.s.employee.userId}}`]);
    for (const u of users) {
      expect(sent).not.toContain(u.email);
      expect(sent).not.toContain(u.display_name);
    }
    expect(sent).toContain("Participants: [P");
    expect(sent).not.toContain(MEETING_TITLE);
    expect(sent).not.toMatch(/050 111 2233|emp\.room/);
    const g = await w.as("manager", "GET", "summary");
    expect(g.body.items[0].evidence.quote)
      .toBe("will mail emp.room@example.com");
    expect(g.body.items[0].evidence.segmentText).toContain("Manager will");
  });

  it("summary_consent_required", async () => {
    const w = await transcribedWorld({ employee: [true, true, false] });
    const r = await w.as("manager", "POST", "summary");
    expect(r.status).toBe(409);
    expect(r.body.error.code).toBe("SUMMARY_CONSENT_MISSING");
    expect(r.body.error.detail).toEqual({ count: "1" });
    expect(w.meet.language.prompts).toEqual([]);
  });

  it("summary_nothing_accepted_not_retried", async () => {
    const w = await world();
    w.meet.language.script(BAD);
    await w.req();
    expect((await runExtractions(w.enter, w.jobDeps)).done).toBe(1);
    expect((await runExtractions(w.enter, w.jobDeps)).done).toBe(0);
    const g = await w.as("manager", "GET", "summary");
    expect(g.body.items).toEqual([]);
    expect(g.body.flags).toContain("NOTHING_ACCEPTED");
    expect(g.body.rejectedCount).toBe(1);
    expect(w.meet.language.prompts.length).toBe(1);
  });

  it("summary_provider_failure_retries", async () => {
    const w = await world();
    const fail = { status: "failed" as const, retryable: true, code: "X" };
    w.meet.language.script(fail);
    w.meet.language.script(fail);
    w.meet.language.script(GOOD);
    await w.req();
    expect((await runExtractions(w.enter, w.jobDeps)).retried).toBe(1);
    expect((await runExtractions(w.enter, w.jobDeps)).retried).toBe(1);
    expect((await runExtractions(w.enter, w.jobDeps)).done).toBe(1);
  });

  it("summary_participants_only and not ready", async () => {
    const w = await world();
    w.meet.language.script(GOOD);
    await w.req();
    await runExtractions(w.enter, w.jobDeps);
    for (const who of ["hr", "owner"] as const) {
      expect((await w.as(who, "GET", "summary")).status).toBe(404);
    }
    const g = await w.as("employee", "GET", "summary");
    expect(g.body.points[0].evidence.quote)
      .toBe("send the budget by Thursday");
    expect((await w.req()).body.error.code).toBe("SUMMARY_EXISTS");
    expect((await w.as("employee", "POST", "summary")).status).toBe(403);
  });

  it("summary_encrypted", async () => {
    const w = await world();
    w.meet.language.script(GOOD);
    await w.req();
    await runExtractions(w.enter, w.jobDeps);
    const rows = await w.rows<Record<string, string | null>>(
      `SELECT s.points_enc, i.text_enc, i.quote_enc, i.segment_text_enc
       FROM meeting_summaries s JOIN meeting_action_items i
         ON i.summary_id = s.id`);
    const text = JSON.stringify(rows);
    for (const word of ["budget", "Thursday", "report", "room"]) {
      expect(text).not.toContain(word);
    }
    expect(JSON.stringify(w.ctx.logs)).not.toMatch(/budget|Thursday/);
  });
});
