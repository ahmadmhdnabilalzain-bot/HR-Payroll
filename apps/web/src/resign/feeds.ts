import type { HomeNotification, HomeTask } from "../demo/data/home-types";
import type { DemoData } from "../demo/data/types";
import { hrefOf } from "../demo/route";
import type { DemoState } from "../demo/state";
import type { Tile } from "../home/board/tiles";
import { itemHref } from "../item/href";
import { personFor } from "../demo/time-off";
import { createT } from "../i18n/t";
import { dayLong, rowsOf, type Row, visibleRows, waitingFor } from "./model";

/**
 * What a resignation adds to the places people look: the To do list
 * (the person whose step waits), the bell (the same person, and the
 * employee as each step is decided), the Home tile of HR, the General
 * manager and the manager (only while something waits for them, so the
 * untouched story's Home does not change), and the count on its menu
 * entry. Only requests made in the session make rows.
 */
const t = createT("en");
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug",
  "Sep", "Oct", "Nov", "Dec"];
const shortDay = (iso: string): string => `${Number(iso.slice(8, 10))} ${
  MONTHS[Number(iso.slice(5, 7)) - 1] ?? ""}`;

/** Where a row opens for this viewer: the item page, which the IT
 * role may not open, so it gets the record. */
export const openHref = (s: Pick<DemoState, "role">, r: Pick<Row, "id">):
  string => s.role === "it" ? hrefOf("resign", r.id)
  : itemHref("resign", r.id);

export function resignTasks(d: DemoData, s: DemoState)
  : (HomeTask & { href: string })[] {
  const me = personFor(d, s.role);
  return waitingFor(rowsOf(d, s), me).map((r) => {
    const c = r.progress.current!;
    const href = openHref(s, r);
    return { id: `resign:${r.id}:${c.order}:${r.progress.marks.length}`,
      assigneeId: me, dueOn: null, dueText: "", urgency: "soon" as const,
      priority: "normal" as const, status: "open" as const,
      completedOn: null,
      title: t(c.verb === "accept" ? "resign.taskAccept"
        : "resign.taskSignOff", { name: r.name }),
      detail: t("resign.taskDetail", { day: dayLong(r.lastDay),
        step: `${c.order}/${r.chain.length}` }),
      source: { kind: "approval" as const, id: r.id },
      subjectEmployeeId: r.employeeId, target: href, href };
  });
}

type Note = HomeNotification & { href: string };

export function resignNotes(d: DemoData, s: DemoState): Note[] {
  const me = personFor(d, s.role);
  const nm = (id: string) => d.people.person(id)?.name.en ?? id;
  const out: Note[] = [];
  const note = (id: string, on: string, level: Note["level"],
    title: string, body: string, r: Row): void => {
    const href = openHref(s, r);
    out.push({ id, assigneeId: me, createdOn: { iso: on,
      display: shortDay(on) }, agoText: on === d.people.asOf ? "Today"
      : shortDay(on), level, title, body, read: false,
    source: { kind: "resign", id: r.id }, target: href, href });
  };
  for (const r of rowsOf(d, s)) {
    const p = r.progress;
    if (p.phase === "waiting" && p.current?.personId === me) {
      note(`note-resign-wait-${r.id}-${p.current.order}`,
        p.last?.on ?? r.sentOn, "action", t("resign.noteWaiting",
          { name: r.name }), t("resign.noteWaitingBody",
          { day: dayLong(r.lastDay) }), r);
    }
    for (const m of p.marks) {
      if (m.verdict === "withdrawn") {
        if (me !== r.employeeId && r.chain.some((c) =>
          c.personId === me)) {
          note(`note-resign-mark-${m.seq}`, m.on, "info",
            t("resign.noteWithdrawn", { name: r.name }), "", r);
        }
        continue;
      }
      const done = m.verdict === "signed" && p.phase === "accepted" &&
        m === p.signed[p.signed.length - 1];
      const youAre = me === r.employeeId;
      const lineManager = r.chain.some((c) => c.personId === me &&
        c.order < (r.chain.length));
      if (youAre) {
        note(`note-resign-mark-${m.seq}`, m.on, done ? "action" : "info",
          m.verdict === "declined" ? t("resign.noteDeclined",
            { name: nm(m.by) })
            : done ? t("resign.noteAccepted")
              : t("resign.noteSigned", { name: nm(m.by) }),
          done ? t("resign.noteAcceptedBody", { day: dayLong(r.lastDay) })
            : "", r);
      } else if (done && lineManager) {
        note(`note-resign-mark-${m.seq}`, m.on, "info",
          t("resign.noteTeamAccepted", { name: r.name }),
          t("resign.noteAcceptedBody", { day: dayLong(r.lastDay) }), r);
      }
    }
  }
  return out;
}

/** The waiting resignations for the viewer's role: a Home tile that
 * only exists while something waits for them. */
export function resignTile(d: DemoData, s: DemoState): Tile {
  const me = personFor(d, s.role);
  const rows = waitingFor(rowsOf(d, s), me)
    .sort((a, b) => a.lastDay.localeCompare(b.lastDay));
  const first = rows[0];
  return { id: "resignations", title: t("resign.tileTitle"),
    status: "action", count: rows.length, unit: t("resign.tileUnit"),
    worst: first === undefined ? "" : t("resign.tileWorst",
      { name: first.name, day: dayLong(first.lastDay) }),
    worstHref: first === undefined ? null : openHref(s, first),
    facts: [], href: hrefOf("resign"), link: t("resign.tileLink"),
    due: null };
}

export const resignWaiting = (d: DemoData, s: DemoState): number =>
  waitingFor(visibleRows(d, s), personFor(d, s.role)).length;
