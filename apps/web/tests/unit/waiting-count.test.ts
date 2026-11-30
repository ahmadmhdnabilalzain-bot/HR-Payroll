import { describe, expect, it } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { decisionsFor, waitingList } from "../../src/demo/approvals";
import { INITIAL, type DemoState, type Role } from "../../src/demo/state";
import { gmBoard } from "../../src/home/board/tiles";
import { inboxTasks } from "../../src/home/inbox/model";
import { signOffTasks, waitingRows } from "../../src/home/waiting";
import { railCount, railFor } from "../../src/nav/rail";
import { asSeat, seatOf } from "../../src/nav/seats";

/**
 * The General manager's hiring and budget sign-offs are Inbox tasks,
 * not approvals. Home's "Waiting for a decision" counts what its list
 * shows: the approvals and those sign-offs, the same number the Inbox
 * badge carries. HR's count stays the approvals alone.
 */
const d = buildDemoSource().at({});
const as = (role: Role): DemoState => ({ ...INITIAL, role });

describe("Waiting for a decision agrees with the Inbox", () => {
  it("the GM count is the approvals plus the open sign-off tasks", () => {
    const s = as("gm");
    const tasks = signOffTasks(d, s);
    expect(tasks.map((t) => t.id)).toEqual(expect.arrayContaining([
      "hiring:signoff:hreq-006", "hiring:budget:bask-001"]));
    const rows = waitingRows(d, s);
    expect(rows.total).toBe(waitingList(d, s).length + tasks.length);
    // Every sign-off the count names is a row in the Inbox's task list.
    const inbox = inboxTasks(d, s).filter((t) => !t.done).map((t) => t.id);
    for (const t of tasks) expect(inbox).toContain(t.id);
    // The board tile and the Inbox badge say the same number.
    const tile = gmBoard(d, s).find((x) => x.id === "decisions")!;
    expect(tile.count).toBe(rows.total);
    const c = { data: d, state: s };
    const seat = asSeat(seatOf(s));
    const badge = railCount(railFor(seat).find((e) => e.id === "inbox")!,
      seat, c);
    expect(badge).toBe(rows.total);
  });

  it("a sign-off marked done leaves the count", () => {
    const s = { ...as("gm"), tasksDone: ["hiring:budget:bask-001"] };
    expect(signOffTasks(d, s).map((t) => t.id))
      .not.toContain("hiring:budget:bask-001");
  });

  it("HR's count is the approvals alone", () => {
    const s = as("hr");
    expect(signOffTasks(d, s)).toEqual([]);
    expect(waitingRows(d, s).total).toBe(waitingList(d, s).length);
    expect(waitingRows(d, s).total).toBe(4);
    expect(decisionsFor(d, s).length).toBeLessThanOrEqual(4);
  });
});
