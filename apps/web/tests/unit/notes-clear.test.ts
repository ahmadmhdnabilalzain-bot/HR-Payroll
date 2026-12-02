import { describe, expect, it } from "vitest";
import { buildDemoData } from "../../src/demo/data/adapter";
import {
  INITIAL,
  reduce,
  type DemoState,
  type Role,
} from "../../src/demo/state";
import {
  bellNotes,
  inboxNotes,
  unreadCount,
} from "../../src/home/inbox/model";
import { clearPlan, waitsForAction } from "../../src/home/inbox/clear";

/**
 * "Clear all" in the bell (home/inbox/clear.ts). Informational notices are
 * cleared; notices that need an action or a decision stay; a cleared notice
 * can be shown again and restored; nothing is removed from the data.
 */
const d = buildDemoData();
const as = (role: Role, more: Partial<DemoState> = {}): DemoState =>
  ({ ...INITIAL, role, ...more });

describe("clearPlan", () => {
  const notes = [
    { id: "info-read", level: "info", unread: false },
    { id: "info-unread", level: "info", unread: true },
    { id: "action-unread", level: "action", unread: true },
    { id: "action-read", level: "action", unread: false },
    { id: "warn-unread", level: "warning", unread: true },
  ];

  it("clears only informational notices", () => {
    const p = clearPlan(notes);
    expect(p.clear).toEqual(["info-read", "info-unread"]);
  });

  it("keeps every action or warning notice, read or unread", () => {
    const p = clearPlan(notes);
    expect(p.staying).toEqual(["action-unread", "action-read",
      "warn-unread"]);
    expect(p.clear.some((id) => p.staying.includes(id))).toBe(false);
  });

  it("asks first only when an action or warning is still unread", () => {
    expect(clearPlan(notes).stayingUnread).toEqual(["action-unread",
      "warn-unread"]);
    expect(clearPlan([{ id: "a", level: "action", unread: false }])
      .stayingUnread).toEqual([]);
  });

  it("waits for action at action and warning levels only", () => {
    expect(waitsForAction({ level: "action" })).toBe(true);
    expect(waitsForAction({ level: "warning" })).toBe(true);
    expect(waitsForAction({ level: "info" })).toBe(false);
  });
});

describe("clear all in the bell", () => {
  // Arjun Menon (manager) has both kinds: at-risk key results (action) and
  // check-ins (info) in the seeded notices.
  const s0 = as("manager");
  const all = inboxNotes(d, s0);
  const info = all.filter((n) => n.level === "info");
  const action = all.filter((n) => waitsForAction(n));

  it("has both kinds to test with", () => {
    expect(info.length).toBeGreaterThan(0);
    expect(action.length).toBeGreaterThan(0);
  });

  it("removes the informational notices from the bell", () => {
    const plan = clearPlan(all);
    const s1 = reduce(s0, { type: "notes-clear", ids: plan.clear });
    const left = bellNotes(d, s1).map((n) => n.id);
    for (const n of info) expect(left).not.toContain(n.id);
  });

  it("keeps every action notice in the bell after clearing", () => {
    const plan = clearPlan(all);
    const s1 = reduce(s0, { type: "notes-clear", ids: plan.clear });
    const left = bellNotes(d, s1).map((n) => n.id);
    for (const n of action) expect(left).toContain(n.id);
  });

  it("counts only uncleared unread notices in the bell", () => {
    const plan = clearPlan(all);
    const s1 = reduce(s0, { type: "notes-clear", ids: plan.clear });
    const unreadLeft = bellNotes(d, s1).filter((n) => n.unread).length;
    expect(unreadLeft).toBe(action.filter((n) => n.unread).length);
    expect(unreadLeft).toBeLessThan(unreadCount(d, s0));
  });

  it("can show cleared notices again and restore them", () => {
    const plan = clearPlan(all);
    const s1 = reduce(s0, { type: "notes-clear", ids: plan.clear });
    // The data still holds every notice; only the bell hides them.
    expect(inboxNotes(d, s1).map((n) => n.id)).toEqual(all.map((n) => n.id));
    const s2 = reduce(s1, { type: "notes-restore", ids: plan.clear });
    expect(bellNotes(d, s2).map((n) => n.id)).toEqual(all.map((n) => n.id));
  });

  it("clears nothing the plan did not list", () => {
    const plan = clearPlan(all);
    const s1 = reduce(s0, { type: "notes-clear", ids: plan.clear });
    expect(s1.notesCleared.sort()).toEqual([...plan.clear].sort());
  });
});
