import type { DemoData } from "../demo/data/types";
import { hrefOf } from "../demo/route";
import type { DemoState } from "../demo/state";
import { sessionNote, sessionTask, shortDate }
  from "../home/inbox/session-rows";
import type { NoteRow, TaskRow } from "../kernel/define";
import { meOf } from "../payrun/flow/view";
import { attendees, meetsOn, type Meeting } from "./model";
import { sayIn } from "./words";

/**
 * The bell and To-do rows for meetings: an invite for each invited
 * person, a reply for the organiser, a cancellation, reminders on the
 * day. Only meetings made in the demo send anything, so the untouched
 * demo's counts do not move. Rows are for the signed-in person; ids are
 * unique per person, event and state and hold no "/". An invite is a
 * bell note and a To-do row, never a decision that waits for HR.
 */
const href = (m: Meeting): string => hrefOf("meetings", m.id);

/** The day after an ISO day. */
export function nextDay(iso: string): string {
  const t = Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1,
    Number(iso.slice(8, 10)) + 1);
  return new Date(t).toISOString().slice(0, 10);
}

const nameIn = (d: DemoData, id: string, lang: "en" | "ar"): string =>
  d.people.person(id)?.name[lang] ?? id;

const mine = (s: DemoState): Meeting[] =>
  s.meetings.items.filter((m) => m.made);

export function meetingTasks(d: DemoData, s: DemoState): TaskRow[] {
  const me = meOf(d, s);
  const en = sayIn("en");
  const ar = sayIn("ar");
  const on = d.payCalendar().asOf;
  return mine(s).filter((m) => m.cancelled === null &&
    m.invitees.some((i) => i.personId === me && i.reply === "pending"))
    .map((m) => sessionTask(me, `mt-todo:${m.id}:${me}`,
      en("todo.reply", { title: m.title }), en("todo.reply.detail"),
      m.date < on ? on : m.date, href(m),
      { title: ar("todo.reply", { title: m.title }),
        text: ar("todo.reply.detail") }));
}

function both(d: DemoData, who: string, m: Meeting,
  key: string, body: string, extra: Record<string, string> = {}):
  [string, string, string, string] {
  const en = sayIn("en");
  const ar = sayIn("ar");
  const v = (l: "en" | "ar"): Record<string, string> => ({ ...extra,
    who: nameIn(d, who, l), title: m.title });
  return [en(key, v("en")), ar(key, v("ar")), en(body, v("en")),
    ar(body, v("ar"))];
}

function row(me: string, id: string, on: string, t: [string, string,
  string, string], m: Meeting): NoteRow {
  return sessionNote(me, id, on, t[0], t[2], href(m),
    { title: t[1], text: t[3] }, "info");
}

function invites(d: DemoData, me: string, m: Meeting): NoteRow[] {
  const who = m.invitees.find((i) => i.personId === me);
  if (who === undefined) return [];
  const x = { date: shortDate(m.date), time: m.time };
  if (m.cancelled !== null) {
    return [row(me, `mt-can:${m.id}:${me}`, m.cancelled.on.slice(0, 10),
      both(d, m.organiserId, m, "note.cancelled", "note.cancelled.body",
        x), m)];
  }
  if (who.reply !== "pending") return [];
  return [row(me, `mt-inv:${m.id}:${me}`, m.on.slice(0, 10),
    both(d, m.organiserId, m, "note.invite", "note.invite.body", x), m)];
}

function replies(d: DemoData, me: string, m: Meeting): NoteRow[] {
  if (m.organiserId !== me || m.cancelled !== null) return [];
  return m.invitees.filter((i) => i.reply !== "pending").map((i) => row(
    me, `mt-rep:${m.id}:${i.personId}:${i.reply}`,
    (i.on ?? m.on).slice(0, 10),
    both(d, i.personId, m, `note.reply.${i.reply}`, "note.reply.body"),
    m));
}

function reminders(d: DemoData, me: string, m: Meeting, on: string):
  NoteRow[] {
  if (m.remindMin <= 0 || !attendees(m).includes(me)) return [];
  const x = { time: m.time };
  const out: NoteRow[] = [];
  if (meetsOn(m, on)) {
    out.push(row(me, `mt-rem:${m.id}:${me}:${on}`, on,
      both(d, me, m, "note.remind", "note.remind.body", x), m));
  }
  if (m.remindMin === 1440 && meetsOn(m, nextDay(on))) {
    out.push(row(me, `mt-rem1:${m.id}:${me}:${on}`, on,
      both(d, me, m, "note.remind.next", "note.remind.body", x), m));
  }
  return out;
}

export function meetingNotes(d: DemoData, s: DemoState): NoteRow[] {
  const me = meOf(d, s);
  const on = d.payCalendar().asOf;
  return mine(s).flatMap((m) => [...invites(d, me, m),
    ...replies(d, me, m), ...(m.cancelled === null
      ? reminders(d, me, m, on) : [])]);
}
