// NEEDS NATIVE REVIEW: the Arabic text here is authored by Claude and
// checked by the advisor method, not native reviewed.
import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { personFor } from "../demo/time-off";
import { sessionNote, sessionTask } from "../home/inbox/session-rows";
import { itemHref } from "../item/href";
import type { NoteRow, TaskRow } from "../kernel/define";
import { hm } from "../absence/classify";
import { shortDaysOf, undecidedShort } from "./flags";

const nameOf = (d: DemoData, id: string): string =>
  d.people.person(id)?.name.en ?? id;
const nameAr = (d: DemoData, id: string): string =>
  d.people.person(id)?.name.ar ?? nameOf(d, id);

/** The item page id of one short day (no "|" in a link). */
export const shortItemId = (employeeId: string, date: string): string =>
  `${employeeId}:${date}`;

export function parseShortId(id: string): { employeeId: string;
  date: string } | null {
  const [employeeId, date, extra] = id.split(":");
  if (employeeId === undefined || date === undefined ||
    extra !== undefined || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  return { employeeId, date };
}

/**
 * Bell rows. HR hears when a person wrote about a short day; the
 * person hears when HR answered. No amount is ever named.
 */
export function flagNotes(d: DemoData, s: DemoState): NoteRow[] {
  const me = personFor(d, s.role);
  const out: NoteRow[] = [];
  for (const n of Object.values(s.shortNotes)) {
    const id = shortItemId(n.employeeId, n.date);
    if (s.role === "hr" && n.decision === null) {
      out.push(sessionNote(me, `short-reason:${id}`, n.sentOn,
        `${nameOf(d, n.employeeId)} wrote about ${n.date}`,
        "A reason came for a day below the standard hours. Read it, " +
        "then mark the day justified or not justified.",
        itemHref("shortfall", id),
        { title: `${nameAr(d, n.employeeId)} كتب عن يوم ${n.date}`,
          text: "وصل سبب ليوم أقل من الساعات المعتادة. اقرأه ثم " +
            "حدّد: مبرَّر أو غير مبرَّر." }));
    }
    if (n.employeeId === me && n.decision !== null) {
      const ok = n.decision.status === "justified";
      out.push(sessionNote(me, `short-answer:${id}:${me}`, n.decision.on,
        ok ? `HR marked ${n.date} as justified`
          : `HR marked ${n.date} as not justified`,
        ok ? "The day no longer shows as below the standard hours."
          : "The day stays on your record as below the standard hours.",
        itemHref("shortfall", id),
        { title: ok ? `سجّلت الموارد البشرية يوم ${n.date} مبرَّرًا`
          : `سجّلت الموارد البشرية يوم ${n.date} غير مبرَّر`,
        text: ok ? "لم يعد اليوم ظاهرًا أقل من الساعات المعتادة."
          : "يبقى اليوم في سجلك أقل من الساعات المعتادة." }));
    }
  }
  return out;
}

/** To-do rows for HR: one line per person with days not yet answered. */
export function flagTasks(d: DemoData, s: DemoState): TaskRow[] {
  if (s.role !== "hr") return [];
  const me = personFor(d, s.role);
  const open = undecidedShort(d, s);
  const people = [...new Set(open.map((x) => x.employeeId))];
  const days = shortDaysOf(d, s);
  return people.map((id) => {
    const mine = open.filter((x) => x.employeeId === id);
    const first = mine[0]!;
    const rows = days.get(id) ?? [];
    const total = rows.reduce((n, r) => n + (r.standard - r.worked), 0);
    return sessionTask(me, `short:${id}`,
      `Hours below the standard: ${nameOf(d, id)}, ${mine.length} ` +
      `${mine.length === 1 ? "day" : "days"}`,
      `${hm(total)} short in all. Open the first day, read the reason ` +
      "if one came, and mark each day.", first.date,
      itemHref("shortfall", shortItemId(id, first.date)),
      { title: `ساعات أقل من المعتاد: ${nameAr(d, id)}، ` +
        `${mine.length} يوم`,
      text: "افتح أول يوم واقرأ السبب إن وُجد ثم حدّد كل يوم." });
  });
}
