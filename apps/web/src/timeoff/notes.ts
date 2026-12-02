// NEEDS NATIVE REVIEW: the Arabic text here is authored by Claude and
// checked by the advisor method, not native reviewed.
import type { DemoData } from "../demo/data/types";
import { hrefOf } from "../demo/route";
import type { DemoState } from "../demo/state";
import { personFor } from "../demo/time-off";
import { sessionNote, shortDate } from "../home/inbox/session-rows";
import type { NoteRow } from "../kernel/define";

/**
 * Bell rows for leave asked in the demo: the person who decides hears
 * of a request, the person who asked hears the answer. Leave already
 * has its own Home rows (the decisions list, "My team's requests"), so
 * there is no To-do row here: it would count the same request twice.
 */
const nameOf = (d: DemoData, id: string): string =>
  d.people.person(id)?.name.en ?? id;

export function leaveNotes(d: DemoData, s: DemoState): NoteRow[] {
  const me = personFor(d, s.role);
  const href = hrefOf("time-off");
  const out: NoteRow[] = [];
  for (const r of s.requests) {
    if (r.withdrawn) continue;
    const when = r.startDate === r.endDate ? shortDate(r.startDate)
      : `${shortDate(r.startDate)} to ${shortDate(r.endDate)}`;
    const v = s.decided[r.approvalId];
    if (r.checkerId === me && r.employeeId !== me && v === undefined) {
      out.push(sessionNote(me, `leave-ask:${r.id}:${me}`, r.requestedOn,
        `${nameOf(d, r.employeeId)} asked for time off`,
        `${when}. Book or decline it from Time off.`, href,
        { title: `${nameOf(d, r.employeeId)} طلب إجازة`,
          text: `${when}. احجزها أو ارفضها من صفحة الإجازات.` }));
    }
    if (r.employeeId === me && v !== undefined) {
      const yes = v === "approve";
      // A declined request says why, when the decline gave a reason.
      const why = s.declineReasons[r.approvalId];
      const reasonEn = !yes && why !== undefined ? ` Reason: ${why}` : "";
      const reasonAr = !yes && why !== undefined ? ` السبب: ${why}` : "";
      out.push(sessionNote(me, `leave-done:${r.id}:${me}:${v}`,
        d.people.asOf, yes ? "Your time off was booked"
          : "Your time off was declined",
        `${when}, by ${nameOf(d, r.checkerId)}.${reasonEn}`, href,
        { title: yes ? "تم حجز إجازتك" : "تم رفض طلب إجازتك",
          text: `${when}، من ${nameOf(d, r.checkerId)}.${reasonAr}` },
        "info"));
    }
  }
  return out;
}
