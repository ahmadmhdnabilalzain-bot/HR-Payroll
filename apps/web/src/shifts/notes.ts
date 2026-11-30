import type { HomeNotification } from "../demo/data/home-types";
import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { personFor } from "../demo/time-off";
import { itemHref } from "../item/href";
import { buildView } from "./model";

/**
 * The bell for Shifts: what staff are told when a roster is published
 * or their shift changes or a claim or swap is decided, and, for a
 * branch manager, each claim and swap that waits for their sign off.
 * In the app only; no email or phone message is sent.
 */
type Note = HomeNotification & { href: string };

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug",
  "Sep", "Oct", "Nov", "Dec"];

const make = (me: string, id: string, title: string, body: string,
  on: string, href: string, level: Note["level"]): Note => ({ id,
  assigneeId: me, title, body, read: false, level, source: { kind:
    "shift", id }, target: href, agoText: "Today", href,
  createdOn: { iso: on, display: `${Number(on.slice(8))} ${
    MONTHS[Number(on.slice(5, 7)) - 1] ?? ""}` } });

export function shiftNotes(d: DemoData, s: DemoState): Note[] {
  const me = personFor(d, s.role);
  const out: Note[] = s.shifts.notes.filter((n) => n.employeeId === me)
    .map((n) => make(me, `shn:${n.id}`, n.title, n.body, n.on, n.href,
      "info"));
  const v = buildView(d, s.shifts);
  const on = d.shifts.asOf;
  const mine = d.shifts.branches.filter((b) => b.managerId === me)
    .map((b) => b.id);
  for (const o of v.opens) {
    const waiting = o.claims.filter((c) => c.decided === null);
    if (mine.includes(o.branchId) && o.filledBy === null &&
      waiting.length > 0) {
      out.push(make(me, `shn:claim:${o.id}:${String(waiting.length)}`,
        "Open shift claims to sign off", `${d.shifts.lib.dayWord(o.date)}: ${
          String(waiting.length)} waiting.`, on, itemHref("shift-claim",
          o.id), "action"));
    }
  }
  for (const w of v.swaps) {
    const from = d.shifts.people.find((x) => x.id === w.fromId);
    if (w.decided === null && from !== undefined &&
      mine.includes(from.branchId)) {
      out.push(make(me, `shn:swap:${w.id}`, "A swap to sign off",
        `${from.name}, ${d.shifts.lib.dayWord(w.date)}.`, on,
        itemHref("shift-swap", w.id), "action"));
    }
  }
  const hr = d.people.personas().hrId;
  for (const c of v.changes) {
    const br = d.shifts.people.find((x) => x.id === c.employeeId)?.branchId;
    const boss = d.shifts.branches.find((x) => x.id === br)?.managerId;
    const free = (who: string | undefined): who is string => who !==
      undefined && c.by !== who && c.employeeId !== who;
    const target = free(boss) ? boss : hr;
    if (c.decided === null && target === me && free(me)) {
      out.push(make(me, `shn:change:${c.id}`, "A shift change to sign off",
        `${d.shifts.people.find((x) => x.id === c.employeeId)?.name ?? ""}, ${
          d.shifts.lib.dayWord(c.date)}.`, on, itemHref("shift-swap",
          c.id), "action"));
    }
  }
  return out;
}
