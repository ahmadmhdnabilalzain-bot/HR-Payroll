import { describe, expect, it } from "vitest";
import { summarisedWorld } from "./helpers/meeting-ai-summary";
import { MEETING_TITLE } from "./helpers/seed-meetings";

const item = (id: string, verb = "") =>
  `action-items/${id}${verb === "" ? "" : `/${verb}`}`;

describe("confirmed action items become tasks", () => {
  it("confirm_creates_one_task_per_item", async () => {
    const w = await summarisedWorld();
    const r = await w.as("manager", "POST", item(w.itemIds[0]!, "confirm"),
      { assigneeUserId: w.s.employee.userId, dueDate: "2026-03-10" });
    expect(r.status, r.text).toBe(200);
    expect(r.body.status).toBe("confirmed");
    expect(r.body.taskId).not.toBeNull();
    const t = await w.as("employee", "GET", `/v1/tasks/${r.body.taskId}`);
    expect(t.status, t.text).toBe(200);
    expect(t.body.source).toBe("meeting-action");
    expect(t.body.flow).toEqual({ type: "meeting", id: w.meetingId });
    expect(t.body.assigneeUserId).toBe(w.s.employee.userId);
    expect(t.body.dueDate).toBe("2026-03-10");
    expect(t.body.title).toBe("Send the budget");
    expect(await w.actions("meeting.item-confirmed")).toEqual([
      { data: { taskId: r.body.taskId } }]);
  });

  it("assignee_self_claim", async () => {
    const w = await summarisedWorld();
    const mine = await w.as("employee", "POST",
      item(w.itemIds[1]!, "confirm"), { assigneeUserId: w.s.employee.userId });
    expect(mine.status, mine.text).toBe(200);
    expect(mine.body.taskId).not.toBeNull();
    const other = await w.as("employee", "POST",
      item(w.itemIds[2]!, "confirm"), { assigneeUserId: w.s.manager.userId });
    expect(other.status).toBe(403);
    expect(other.body.error.code).toBe("FORBIDDEN");
  });

  it("confirm_twice_one_task (serial)", async () => {
    const w = await summarisedWorld();
    const [a, b] = await Promise.all([
      w.as("manager", "POST", item(w.itemIds[1]!, "confirm"),
        { assigneeUserId: w.s.employee.userId }),
      w.as("employee", "POST", item(w.itemIds[1]!, "confirm"),
        { assigneeUserId: w.s.employee.userId })]);
    expect([a.status, b.status].sort()).toEqual([200, 409]);
    expect([a, b].find((x) => x.status === 409)!.body.error.code)
      .toBe("ITEM_NOT_PROPOSED");
    const tasks = await w.rows<{ id: string }>(
      "SELECT id FROM tasks WHERE flow_type = 'meeting' AND flow_id = $1",
      [w.meetingId]);
    expect(tasks.length).toBe(1);
  });

  it("assignee_must_be_participant", async () => {
    const w = await summarisedWorld({ third: true });
    const hr = await w.as("manager", "POST", item(w.itemIds[0]!, "confirm"),
      { assigneeUserId: w.s.hr.userId });
    expect(hr.status).toBe(422);
    expect(hr.body.error.code).toBe("ASSIGNEE_NOT_PARTICIPANT");
    await w.as("manager", "POST", `participants/${w.third!.userId}/remove`);
    const gone = await w.as("manager", "PATCH", item(w.itemIds[0]!),
      { assigneeUserId: w.third!.userId });
    expect(gone.body.error.code).toBe("ASSIGNEE_NOT_PARTICIPANT");
  });

  it("edit_does_not_create_task", async () => {
    const w = await summarisedWorld();
    const e = await w.as("manager", "PATCH", item(w.itemIds[0]!),
      { assigneeUserId: w.s.employee.userId, text: "Send the final budget" });
    expect(e.status, e.text).toBe(200);
    expect(e.body.status).toBe("proposed");
    expect(e.body.taskId).toBeNull();
    expect(e.body.edited).toBe(true);
    expect(e.body.text).toBe("Send the final budget");
    expect(await w.rows("SELECT 1 FROM tasks")).toEqual([]);
    const p = await w.as("employee", "PATCH", item(w.itemIds[0]!),
      { text: "x" });
    expect(p.status).toBe(403);
  });

  it("reject_then_confirm_409", async () => {
    const w = await summarisedWorld();
    const r = await w.as("manager", "POST", item(w.itemIds[2]!, "reject"),
      {});
    expect(r.body.status).toBe("rejected");
    const c = await w.as("manager", "POST", item(w.itemIds[2]!, "confirm"),
      { assigneeUserId: w.s.employee.userId });
    expect(c.status).toBe(409);
    expect(c.body.error.code).toBe("ITEM_NOT_PROPOSED");
  });

  it("task_carries_no_meeting_content", async () => {
    const w = await summarisedWorld();
    const r = await w.as("manager", "POST", item(w.itemIds[0]!, "confirm"),
      { assigneeUserId: w.s.employee.userId });
    for (const path of ["/v1/tasks", `/v1/tasks/${r.body.taskId}`]) {
      const t = await w.as("hr", "GET", path);
      expect(t.status, t.text).toBe(200);
      for (const x of [MEETING_TITLE, "by Thursday", "Sara will",
        "send the budget by"]) {
        expect(t.text, `${path} ${x}`).not.toContain(x);
      }
    }
    const t = await w.as("hr", "GET", `/v1/tasks/${r.body.taskId}`);
    expect(t.body.description).toMatch(new RegExp("^Action item " +
      "confirmed from a meeting on \\d{4}-\\d{2}-\\d{2} at 00:01 of the " +
      "recording\\. Open the meeting to see the words it came from\\.$"));
  });

  it("due_date_in_past", async () => {
    const w = await summarisedWorld();
    const r = await w.as("manager", "POST", item(w.itemIds[0]!, "confirm"),
      { assigneeUserId: w.s.employee.userId, dueDate: "2026-02-01" });
    expect(r.status).toBe(422);
    expect(r.body.error.code).toBe("DUE_DATE_IN_PAST");
  });
});
