import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import type { NoteRow, TaskRow } from "../kernel/define";
import { meOf } from "../payrun/flow/view";
import { asksOf, waitingChanges } from "./model";
import { say } from "./words";

/**
 * What the account mapping puts on Home: To-do for the General manager
 * when a change waits, bell notes both ways. No row holds an amount (a
 * mapping holds none), none is an approvals-inbox decision, so HR's
 * "Waiting for a decision" never moves, and an untouched demo has none.
 */
const PAGE = "#/setup/erp/gl";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug",
  "Sep", "Oct", "Nov", "Dec"];
const day = (iso: string) => ({ iso, display: `${Number(iso.slice(8, 10))
} ${MONTHS[Number(iso.slice(5, 7)) - 1] ?? ""}` });

export function gexTasks(d: DemoData, s: DemoState): TaskRow[] {
  const me = meOf(d, s);
  if (s.role !== "gm") return [];
  return waitingChanges(s.gexLog).filter((a) => a.by !== me).map((a) => {
    const name = d.employee(a.by).name.en;
    const id = `gexport:${a.seq}`;
    return { id, assigneeId: me, title: say("en", "w.task"),
      detail: say("en", "w.taskText", { name }), dueOn: null, dueText: "",
      urgency: "soon", priority: "normal", status: "open",
      completedOn: null, source: { kind: "checklist", id },
      subjectEmployeeId: null, target: PAGE, href: PAGE,
      ar: { title: say("ar", "w.task"), text: say("ar", "w.taskText",
        { name }) } } satisfies TaskRow;
  });
}

export function gexNotes(d: DemoData, s: DemoState): NoteRow[] {
  const me = meOf(d, s);
  const today = d.payCalendar().asOf;
  const out: NoteRow[] = [];
  const note = (id: string, on: string, level: NoteRow["level"],
    key: "w.noteWaiting" | "w.noteSigned" | "w.noteDeclined",
    body: string): NoteRow => ({ id: `note-gexport-${id}`,
    assigneeId: me, createdOn: day(on),
    agoText: on === today ? "Today" : day(on).display, level,
    title: say("en", key), body, read: false,
    source: { kind: "ledger", id }, target: PAGE, href: PAGE,
    ar: { title: say("ar", key), text: body } });
  for (const a of waitingChanges(s.gexLog)) {
    if (s.role !== "gm" || a.by === me) continue;
    out.push(note(`w-${a.seq}`, a.on, "action", "w.noteWaiting",
      say("en", "w.taskText", { name: d.employee(a.by).name.en })));
  }
  for (const e of s.gexLog) {
    if (e.kind !== "decide") continue;
    const ask = asksOf(s.gexLog).find((a) => a.seq === e.of);
    if (ask === undefined || ask.by !== me) continue;
    const signed = e.verdict === "sign";
    out.push(note(`d-${e.seq}`, e.on, signed ? "info" : "action",
      signed ? "w.noteSigned" : "w.noteDeclined",
      signed ? say("en", "a.signed") : e.note));
  }
  return out;
}
