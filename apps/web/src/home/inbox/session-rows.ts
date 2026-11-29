import type { HomeNotification, HomeTask } from "../../demo/data/home-types";
import type { NoteRow, TaskRow } from "../../kernel/define";

/**
 * Rows for things done in the demo (a request sent, a decision made).
 * Every provider that uses these returns nothing until someone acts, so
 * the seeded Home counts stay where they are. Ids are unique per
 * recipient and per event, and hold no "/" (they go in a link). Titles
 * and links never hold an amount or pay.
 */
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug",
  "Sep", "Oct", "Nov", "Dec"];

/** "26 Oct". */
export const shortDate = (iso: string): string =>
  `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1] ?? ""}`;

export interface Wording { title: string; text: string }

export function sessionNote(me: string, id: string, on: string,
  title: string, body: string, href: string, ar?: Wording,
  level: HomeNotification["level"] = "action"): NoteRow {
  return { id, assigneeId: me, createdOn: { iso: on,
    display: shortDate(on) }, agoText: "Today", level, title, body,
  read: false, source: { kind: "request", id }, target: href, href,
  ...(ar === undefined ? {} : { ar }) };
}

export function sessionTask(me: string, id: string, title: string,
  detail: string, due: string, href: string, ar?: Wording): TaskRow {
  const task: HomeTask = { id, assigneeId: me, title, detail,
    dueOn: { iso: due, display: shortDate(due) }, dueText: "Waiting for you",
    urgency: "soon", priority: "normal", status: "open", completedOn: null,
    source: { kind: "checklist", id }, subjectEmployeeId: null,
    target: href };
  return { ...task, href, ...(ar === undefined ? {} : { ar }) };
}
