// NEEDS NATIVE REVIEW: the Arabic text here is authored by Claude and
// checked by the advisor method, not native reviewed.
import type { DemoData } from "../demo/data/types";
import { hrefOf } from "../demo/route";
import type { DemoState } from "../demo/state";
import { sessionNote, sessionTask } from "../home/inbox/session-rows";
import type { NoteRow, TaskRow } from "../kernel/define";
import { meOf } from "../payrun/flow/view";
import { mayWork, seatOf } from "./access";
import { stateOf, waitingSeat, type LeaveAdvance } from "./model";
import { sayIn } from "./words";

/**
 * What waits for a person, and the To-do and bell rows that follow. One
 * selector read by the navigation count, the To-do and the bell, so the
 * three agree. Nothing exists until someone asks for an advance, so the
 * untouched demo has no rows here. Titles and links hold no amount and
 * no name.
 */
export function waitingFor(s: DemoState, me: string): LeaveAdvance[] {
  if (!mayWork(s)) return [];
  const seat = seatOf(s);
  return s.leaveAdv.items.filter((a) => {
    const st = stateOf(a);
    if (st === "waiting") {
      const n = a.signs.findIndex((x) => x === null);
      return waitingSeat(a) === seat && a.employeeId !== me &&
        !a.signs.slice(0, n).some((x) => x?.by === me);
    }
    return st === "signed-off" && (seat === "hr" || seat === "finance");
  });
}

const PAGE = (id: string): string => hrefOf("leaveadv", id);

export function leaveAdvTasks(d: DemoData, s: DemoState): TaskRow[] {
  const me = meOf(d, s);
  const on = d.payCalendar().asOf;
  const en = sayIn("en");
  const ar = sayIn("ar");
  return waitingFor(s, me).map((a) => {
    const st = stateOf(a);
    const n = a.signs.findIndex((x) => x === null);
    const key = st === "signed-off" ? "task.pay"
      : n === CHAIN_LAST(a) ? "task.sign" : "task.check";
    return sessionTask(me, `la-task:${a.id}:${st}:${n}`,
      en(key, { id: a.id }), en("task.detail"), on, PAGE(a.id),
      { title: ar(key, { id: a.id }), text: ar("task.detail") });
  });
}

const CHAIN_LAST = (a: LeaveAdvance): number => a.signs.length - 1;

/** The person who asked hears each step; nobody else is told here. */
export function leaveAdvNotes(d: DemoData, s: DemoState): NoteRow[] {
  const me = meOf(d, s);
  const on = d.payCalendar().asOf;
  const en = sayIn("en");
  const ar = sayIn("ar");
  const out: NoteRow[] = [];
  for (const a of s.leaveAdv.items) {
    if (a.employeeId !== me) continue;
    const done = a.signs.filter((x) => x !== null).length;
    const key = a.declined !== null ? "note.declined"
      : stateOf(a) === "signed-off" || stateOf(a) === "paid"
        ? "note.signed" : done > 0 ? "note.checked" : "";
    if (key === "") continue;
    out.push(sessionNote(me, `la-note:${a.id}:${key}:${done}`,
      (a.declined?.on ?? a.signs.at(-1)?.on ?? on).slice(0, 10),
      en(key, { id: a.id }), en("note.body"), PAGE(a.id),
      { title: ar(key, { id: a.id }), text: ar("note.body") }, "info"));
  }
  return out;
}
