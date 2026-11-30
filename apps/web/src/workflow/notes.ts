import { askHref, askRows, type AskRow } from "../asks/model";
import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { personFor } from "../demo/time-off";
import type { NoteRow } from "../kernel/define";
import { notifyFor } from "./engine";
import { sayIn } from "./words";

/**
 * Inbox rows a custom route makes: the people on a step's list of
 * those told, once that step is signed off; and the person a waiting
 * step escalated to. Only requests sent under a custom route make rows,
 * so the seeded Home counts never move.
 */
const en = sayIn("en");
const ar = sayIn("ar");

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug",
  "Sep", "Oct", "Nov", "Dec"];

function row(me: string, id: string, title: [string, string],
  body: [string, string], on: string, href: string): NoteRow {
  return { id, assigneeId: me, title: title[0], body: body[0],
    read: false, level: "info", createdOn: { iso: on,
      display: `${Number(on.slice(8, 10))} ${MONTHS[Number(on.slice(5,
        7)) - 1] ?? ""}` },
    agoText: "Today", source: { kind: "request", id }, target: href, href,
    ar: { title: title[1], text: body[1] } };
}

function signedRows(d: DemoData, s: DemoState, a: AskRow, me: string)
  : NoteRow[] {
  const href = askHref(d, s, a);
  const req = `${a.name}, ${d.people.person(a.employeeId)?.name.en ?? ""}`;
  return a.progress.marks.filter((m) => m.verdict === "signed" &&
    notifyFor(a.wf!, m.order).includes(me)).map((m) => {
    const v = { name: m.name, n: m.order, req };
    return row(me, `wf-told:${m.seq}`, [en("note.signed", v),
      ar("note.signed", v)], [en("note.signedBody"),
      ar("note.signedBody")], m.on, href);
  });
}

function escalatedRows(d: DemoData, s: DemoState, a: AskRow, me: string)
  : NoteRow[] {
  const p = a.progress;
  if (p.state !== "waiting") return [];
  const req = `${a.name}, ${d.people.person(a.employeeId)?.name.en ?? ""}`;
  return p.waitingOn.filter((c) => c.personId === me &&
    c.standIn !== null).map((c) => {
    const step = a.wf!.steps.find((x) => x.order === c.order);
    const v = { req, n: c.order, days: step?.escalate?.days ?? 0 };
    return row(me, `wf-esc:${a.id}:${c.order}`, [en("note.esc", v),
      ar("note.esc", v)], [en("note.escBody", v), ar("note.escBody", v)],
    d.signing.asOf, askHref(d, s, a));
  });
}

export function workflowNotes(d: DemoData, s: DemoState): NoteRow[] {
  const me = personFor(d, s.role);
  return askRows(s).filter((a) => a.wf !== undefined).flatMap((a) =>
    [...signedRows(d, s, a, me), ...escalatedRows(d, s, a, me)]);
}
