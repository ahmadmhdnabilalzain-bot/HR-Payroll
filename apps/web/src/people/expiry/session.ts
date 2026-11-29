// NEEDS NATIVE REVIEW: the Arabic text here is authored by Claude and
// checked by the advisor method, not native reviewed.
import type { DemoData } from "../../demo/data/types";
import { hrefOf } from "../../demo/route";
import type { DemoState } from "../../demo/state";
import { personFor } from "../../demo/time-off";
import { sessionNote, sessionTask } from "../../home/inbox/session-rows";
import type { NoteRow, TaskRow } from "../../kernel/define";

/**
 * Renewals started on Documents expiring. A renewal does not change
 * the expiry counts (the paper still ends), so it shows as work: a
 * To-do row for whoever it was given to, and a bell row for the person
 * whose paper it is. One selector (`renewalsFor`) feeds both and the
 * Home tile's "Renewals started" line.
 */
const EXPIRING = hrefOf("people", "papers", "expiring");
const MINE = hrefOf("me", "papers", "expiring");

interface Started { rowId: string; taskId: string; title: string;
  holder: string; assigneeId: string; notifiedId: string | null;
  dueDate: string; on: string; kind: string }

/** Every renewal started in the demo, for papers still on the feed. */
export function renewalsStarted(d: DemoData, s: DemoState): Started[] {
  return d.expiry.feed().flatMap((r) => {
    const x = s.renewals[r.id];
    // Documents expiring lists the rows that are not "later".
    if (x === undefined || r.bucket === "later") return [];
    return [{ rowId: r.id, taskId: x.taskId,
      title: `Renew ${r.display.kind.toLowerCase()}: ${r.holderName}`,
      holder: r.holderName, assigneeId: x.assigneeId,
      notifiedId: x.notifiedId, dueDate: x.dueDate, on: x.on,
      kind: r.display.kind }];
  });
}

export function renewalTasks(d: DemoData, s: DemoState): TaskRow[] {
  const me = personFor(d, s.role);
  // The task goes to the HR queue owner; the HR seat works that queue.
  return renewalsStarted(d, s).filter((x) => x.assigneeId === me ||
    (s.role === "hr" && x.assigneeId === d.papers.queueOwnerId))
    .map((x) => sessionTask(me, `renewal:${x.taskId}`, x.title,
      `${x.kind} ends soon`, x.dueDate, EXPIRING,
      { title: `جدّد ${x.kind}: ${x.holder}`,
        text: "بدأ التجديد من صفحة المستندات المنتهية" }));
}

export function renewalNotes(d: DemoData, s: DemoState): NoteRow[] {
  const me = personFor(d, s.role);
  return renewalsStarted(d, s).filter((x) => x.notifiedId === me)
    .map((x) => sessionNote(me, `renewal-note:${x.taskId}:${me}`, x.on,
      `HR started the renewal of your ${x.kind.toLowerCase()}`,
      "Upload the renewed paper when you have it.", MINE,
      { title: `بدأت الموارد البشرية تجديد ${x.kind}`,
        text: "ارفع الوثيقة المجددة عند توفرها." }, "info"));
}
