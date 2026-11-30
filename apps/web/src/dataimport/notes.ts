// NEEDS NATIVE REVIEW: the Arabic text here is authored by Claude.
import type { DemoData } from "../demo/data/types";
import { hrefOf } from "../demo/route";
import type { DemoState } from "../demo/state";
import { personFor } from "../demo/time-off";
import { sessionNote, sessionTask } from "../home/inbox/session-rows";
import type { NoteRow, TaskRow } from "../kernel/define";
import { say } from "./strings";
import { pendingOf } from "./state";

/** The General manager hears of a roll back waiting; HR hears it was
 * signed off. Only the batch number is named: no count, no amount. */
export function importNotes(d: DemoData, s: DemoState): NoteRow[] {
  const me = personFor(d, s.role);
  const out: NoteRow[] = [];
  for (const b of s.diBatches) {
    const href = hrefOf("dimport", "batch", String(b.no));
    if (s.role === "gm" && b.status === "pending" && b.rollback) {
      out.push(sessionNote(me, `di-wait:${b.no}`, b.rollback.on,
        say("en", "n.title", { no: b.no }), say("en", "n.body"), href,
        { title: say("ar", "n.title", { no: b.no }),
          text: say("ar", "n.body") }));
    }
    if (s.role === "hr" && b.rollback?.signedOn != null) {
      out.push(sessionNote(me, `di-signed:${b.no}`, b.rollback.signedOn,
        say("en", "n.done", { no: b.no }), say("en", "n.doneBody"), href,
        { title: say("ar", "n.done", { no: b.no }),
          text: say("ar", "n.doneBody") }, "info"));
    }
  }
  return out;
}

export function importTasks(d: DemoData, s: DemoState): TaskRow[] {
  if (s.role !== "gm") return [];
  const me = personFor(d, s.role);
  return pendingOf(s).map((b) => sessionTask(me, `di-wait:${b.no}`,
    say("en", "n.title", { no: b.no }), say("en", "n.body"),
    b.rollback?.on ?? d.people.asOf,
    hrefOf("dimport", "batch", String(b.no)),
    { title: say("ar", "n.title", { no: b.no }),
      text: say("ar", "n.body") }));
}
