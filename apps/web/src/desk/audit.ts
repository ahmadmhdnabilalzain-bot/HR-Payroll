import type { AuditAddition } from "../demo/audit-state";
import type { Make } from "../kernel/define";
import type { DemoState } from "../demo/state";
import { isDeclineEntry, type DeskAction, type DeskEntry } from "./log";
import { pageById } from "./pages";

/**
 * The audit line for a desk step. The trail reaches IT and every item
 * history, so a line carries the action and the idea's own verb, never
 * a person's name, an account, a note or an amount. An undo is its own
 * line (the trail is append only).
 */
export function deskAudit(a: DeskAction, s: DemoState, make: Make,
  who: string): AuditAddition | null {
  const e: DeskEntry | undefined = a.type === "desk-unlog"
    ? s.desk.log.find((x) => x.seq === a.seq)
    : { ...a.entry, seq: s.desk.next };
  if (e === undefined) return null;
  const page = pageById(e.idea);
  if (page === undefined) return null;
  const verb = page.verbs[e.kind] ?? "took a step";
  const sub = page.subject?.(e) ?? { kind: "desk", label: page.title };
  // The record's own id is not used: it names a person (a staff id) or
  // points at an item no resolver answers for the reader of the trail.
  // The line carries the idea and the entry's number, nothing else.
  const subject = { kind: sub.kind, id: `desk-${String(e.seq)}`,
    label: sub.label };
  return a.type === "desk-unlog"
    ? make("people.desk-step-undone", "people", subject,
      `${who} took back a step on ${page.title}: ${verb}.`)
    : make("people.desk-step", "people", subject, `${who} ${verb}.` +
      (isDeclineEntry(e) ? " A reason was given." : ""));
}
