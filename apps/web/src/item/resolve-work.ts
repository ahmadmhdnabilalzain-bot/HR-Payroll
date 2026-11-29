import { okrItem } from "../okr/item";
import { tasksOf } from "../ops/model";
import { taskHref } from "../ops/TaskParts";
import { inboxNotes } from "../home/inbox/model";
import { hrefOf } from "../demo/route";
import { mayView } from "./access";
import { expiry } from "./resolve-people";
import { approvalOf, decisionModel, payIssue } from "./resolve-pay";
import type { Ctx, ItemModel, Resolver } from "./types";
import { nameOf } from "./util";

/**
 * Work items: a task someone was given, and a notification, which is
 * only ever a doorway: it opens the item it is about, or says what it
 * says and where to go. No notification is a dead end.
 */

export const task: Resolver = (c, id) => {
  const { d, s, time } = c;
  if (time === null) return null;
  const t = tasksOf(time, s).find((x) => x.id === id);
  if (t === undefined) return null;
  const done = t.phase === "done";
  const late = t.phase === "overdue";
  return { type: "task", id, label: "Task", title: t.title,
    what: t.note === "" ? `${t.title}. Given to ${nameOf(d, t.assigneeId)}` +
      ` by ${nameOf(d, t.assignerId)}.` : t.note,
    why: late ? "It is past its date, so whoever waits on it is waiting."
      : "Someone is counting on it by the date shown.",
    since: { iso: s.tasksMade.find((x) => x.id === id)?.createdOn ??
      time.workTasks.find((x) => x.id === id)?.createdOn ?? t.dueDate,
    word: "Given on" },
    state: done ? "done" : "open", stateWord: done ? "Done"
      : t.phase === "overdue" ? "Overdue" : t.phase === "due-today"
        ? "Due today" : "On track",
    personId: t.assigneeId, involves: [t.assigneeId, t.assignerId],
    ownerKey: null, ownerId: t.assigneeId,
    how: ["Do the work.", "Mark it done here or on My tasks.",
      "The person who gave it sees that it is done."],
    fix: { kind: "task", task: t }, record: { href: taskHref(s.role, id),
      label: "Open the task" }, pay: false,
    facts: [{ label: "Due", value: t.title, iso: t.dueDate }] };
};

/** What a notification is about, as an item page, when it maps. */
function rootOf(c: Ctx, kind: string, id: string): ItemModel | null {
  switch (kind) {
    case "approval": {
      const a = approvalOf(c, id);
      return a === undefined ? null : decisionModel(c, a, "decision");
    }
    case "document": return expiry(c, id);
    case "issue": return payIssue(c, id);
    case "task": return task(c, id);
    case "okr": return okrItem(c, id);
    default: return null;
  }
}

export const notification: Resolver = (c, id) => {
  const { d, s } = c;
  const n = inboxNotes(d, s).find((x) => x.id === id);
  if (n === undefined) return null;
  const root = rootOf(c, n.source.kind, n.source.id);
  if (root !== null && mayView(c, root)) {
    return { ...root, via: n.title, noteId: n.id };
  }
  return { type: "notification", id, label: "Notification",
    title: n.title, what: n.body,
    why: "It tells you something changed that you may need to act on.",
    since: { iso: n.createdOn.iso, word: "Sent on" },
    state: n.unread ? "open" : "done", stateWord: n.unread ? "Unread"
      : "Read", personId: null, involves: [n.assigneeId],
    ownerKey: null, ownerId: n.assigneeId,
    how: ["Read it.", "Open the record it is about, if there is one.",
      "Reply, ask or add a note below."],
    fix: { kind: "steps" }, record: { href: n.href.startsWith("#/item/")
      ? hrefOf("home") : n.href, label: "Open what it is about" },
    pay: false, noteId: n.id,
    facts: [{ label: "Sent", value: n.title, iso: n.createdOn.iso }] };
};
