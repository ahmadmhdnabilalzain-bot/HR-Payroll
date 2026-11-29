import type { DemoData } from "../demo/data/types";
import type { Edit } from "../demo/data/shifts-types";
import {
  item,
  pubKey,
  type Op,
  type ShiftChange,
  type ShiftNote,
  type ShiftsAudit,
} from "../demo/shifts-state";
import { hrefOf } from "../demo/route";
import type { Role } from "../demo/state";
import { cellFor, isPublished, type ShiftsView } from "./model";

/**
 * The ops each Shifts action makes (pure: the screens dispatch them
 * through `useShiftsAct`). Ids come from the state's counter so the
 * same click makes the same ids and an undo removes exactly them.
 */
export class Ids {
  private n: number;
  constructor(n: number) { this.n = n; }
  take(prefix: string): string {
    const id = `${prefix}-${String(this.n)}`;
    this.n += 1;
    return id;
  }
  op(): Op { return { k: "set", f: "nextN", v: this.n }; }
}

export interface Doer { by: string; role: Role; on: string }

export const doer = (d: DemoData, role: Role, me: string): Doer =>
  ({ by: me, role, on: d.shifts.asOf });

export const shiftWord = (d: DemoData, id: string | null): string =>
  id === null ? "off" : d.shifts.shifts.find((x) => x.id === id)
    ?.label.toLowerCase() ?? id;

export const NOTE_HREF = hrefOf("me", "shifts");

/** One person's day set to a shift, or off, with the change tracked. */
export function editOps(d: DemoData, v: ShiftsView, ids: Ids, w: Doer,
  id: string, date: string, e: Edit): Op[] {
  const cell = cellFor(v, id, date);
  const p = d.shifts.people.find((x) => x.id === id);
  if (cell === undefined || p === undefined) return [];
  const from = cell.kind === "shift" ? cell.shiftId : null;
  const branchId = e.branchId ?? p.branchId;
  const monday = d.shifts.lib.mondayOf(date);
  const change: ShiftChange = { id: ids.take("shc"), branchId,
    employeeId: id, date, from, to: e.shiftId, by: w.by, on: w.on,
    afterPublish: isPublished(v, d, branchId, monday), told: false };
  return [{ k: "put", f: "edits", key: `${id}|${date}`, v: e },
    { k: "push", f: "log", v: item(change) }];
}

const note = (ids: Ids, employeeId: string, title: string, body: string,
  on: string): Op => {
  const n: ShiftNote = { id: ids.take("shn"), employeeId, title, body, on,
    href: NOTE_HREF };
  return { k: "push", f: "notes", v: item(n) };
};

/** Publish a branch's week: remember it, tell each person on it. */
export function publishOps(d: DemoData, v: ShiftsView, ids: Ids, w: Doer,
  branchId: string, monday: string): Op[] {
  const week = d.shifts.lib.datesOf(monday, 1);
  const snapshot: Record<string, (string | null)[]> = {};
  const told: Op[] = [];
  for (const r of v.rows) {
    const mine = r.cells.filter((c) => week.includes(c.date));
    const here = mine.filter((c) => c.branchId === branchId &&
      c.kind === "shift");
    if (here.length === 0) continue;
    snapshot[r.employeeId] = mine.map((c) => c.kind === "shift"
      ? c.shiftId : null);
    told.push(note(ids, r.employeeId, "Your roster is published",
      `${d.shifts.branch(branchId).name}, week of ` +
      `${d.shifts.lib.dayWord(monday)}: ${String(here.length)} ` +
      `${here.length === 1 ? "shift" : "shifts"}.`, w.on));
  }
  return [{ k: "put", f: "published", key: pubKey(branchId, monday),
    v: { ...w, snapshot } }, ...told, ids.op()];
}

/** Tell the people whose published week has changed since. */
export function republishOps(d: DemoData, v: ShiftsView, ids: Ids, w: Doer,
  branchId: string, monday: string): Op[] {
  const week = d.shifts.lib.datesOf(monday, 1);
  const open = v.s.log.filter((c) => c.branchId === branchId &&
    c.afterPublish && !c.told && week.includes(c.date));
  const ops: Op[] = [];
  for (const c of open) {
    ops.push({ k: "pull", f: "log", id: c.id },
      { k: "push", f: "log", v: item({ ...c, told: true }) },
      note(ids, c.employeeId, "Your shift changed",
        `${d.shifts.lib.dayWord(c.date)}: ${shiftWord(d, c.from)} is now ` +
        `${shiftWord(d, c.to)}.`, w.on));
  }
  return [...ops, ids.op()];
}

export const audit = (action: string, summary: string, kind: string,
  id: string, label: string, type?: string): ShiftsAudit => ({ action,
  summary, subject: { kind, id, label, ...(type === undefined ? {}
    : { type }) } });

/** The roster record the trail files changes under. */
export const rosterAudit = (d: DemoData, action: string, summary: string,
  branchId: string, monday: string): ShiftsAudit => audit(action, summary,
  "roster", `roster:${branchId}:${monday}`, `${d.shifts.branch(branchId)
    .name} roster, week of ${d.shifts.lib.dayWord(monday)}`);
