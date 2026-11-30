import type { NoteRow, TaskRow } from "../kernel/define";
import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { personFor } from "../demo/time-off";
import { createT, type MessageKey } from "../i18n/t";
import type { NoticeKind, PayNotice } from "../pay/pay-state";

/**
 * A held salary, fine, bonus or commission sent to a named person with a
 * note (24aq). The recipient is chosen from the two people who run pay
 * (the HR manager and the General manager), never the sender; the
 * notice reaches the recipient's bell and To-do and stays until they
 * open it. Pure: it reads the store. No amount is ever in a notice.
 */
export const KIND_WORD: Record<NoticeKind, MessageKey> = {
  "held-salary": "payfx.noticeHeld", fine: "payfx.noticeFine",
  bonus: "payfx.noticeBonus", commission: "payfx.noticeCommission",
};

export interface Recipient { id: string; name: string }

/** Who a notice can go to: the pay run's two people, not the sender. */
export function recipientsFor(d: DemoData, s: DemoState): Recipient[] {
  const me = personFor(d, s.role);
  const r = d.runPeople();
  return [r.makerId, r.checkerId].filter((id, i, all) =>
    id !== me && all.indexOf(id) === i)
    .map((id) => ({ id, name: d.employee(id).name.en }));
}

/** A note is required and read as typed, trimmed. */
export const noteOk = (note: string): boolean => note.trim().length > 0;

/** The notices the viewer has not opened yet. */
export function noticesFor(d: DemoData, s: DemoState): PayNotice[] {
  const me = personFor(d, s.role);
  return s.payNotices.filter((n) => n.recipientId === me && !n.read);
}

/** Every notice the viewer sent or may open (the GM list reads this). */
export function noticesSeenBy(d: DemoData, s: DemoState): PayNotice[] {
  const me = personFor(d, s.role);
  return s.payNotices.filter((n) => n.recipientId === me || n.by === me);
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug",
  "Sep", "Oct", "Nov", "Dec"];
const short = (iso: string): string =>
  `${Number(iso.slice(8))} ${MONTHS[Number(iso.slice(5, 7)) - 1] ?? ""}`;

function row(d: DemoData, n: PayNotice) {
  const en = createT("en");
  const ar = createT("ar");
  const what = { en: en(KIND_WORD[n.kind]), ar: ar(KIND_WORD[n.kind]) };
  const from = d.employee(n.by).name;
  return { what, from, en, ar,
    detail: { en: `${from.en}: ${n.note}`, ar: `${from.ar}: ${n.note}` } };
}

export function noticeTasks(d: DemoData, s: DemoState): TaskRow[] {
  return noticesFor(d, s).map((n): TaskRow => {
    const r = row(d, n);
    return { id: `paynotice:${n.id}`,
      assigneeId: personFor(d, s.role),
      title: r.en("payfx.noticeTask", { what: r.what.en,
        name: n.subject }),
      detail: r.detail.en, dueOn: null, dueText: "", urgency: "soon",
      priority: "normal", status: "open", completedOn: null,
      source: { kind: "checklist", id: n.id }, subjectEmployeeId: null,
      target: n.href, href: n.href,
      ar: { title: r.ar("payfx.noticeTask", { what: r.what.ar,
        name: n.subject }), text: r.detail.ar } };
  });
}

export function noticeNotes(d: DemoData, s: DemoState): NoteRow[] {
  return noticesFor(d, s).map((n): NoteRow => {
    const r = row(d, n);
    return { id: `paynotice-note:${n.id}`,
      assigneeId: personFor(d, s.role),
      title: r.en("payfx.noticeNote", { what: r.what.en,
        name: n.subject }),
      body: r.detail.en, read: false, level: "info",
      createdOn: { iso: n.on, display: short(n.on) }, agoText: "Today",
      source: { kind: "request", id: n.id }, target: n.href,
      href: n.href,
      ar: { title: r.ar("payfx.noticeNote", { what: r.what.ar,
        name: n.subject }), text: r.detail.ar } };
  });
}
