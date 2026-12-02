import type { Fils } from "@payroll/engine";
import type { DemoData } from "../demo/data/types";
import { item, type ChangeReq, type Op } from "../demo/shifts-state";
import type { T } from "../i18n/t";
import {
  cellFor,
  type Check,
  type ChangeView,
  type Scope,
  type ShiftsView,
} from "./model";
import { audit, editOps, type Doer, type Ids } from "./ops";
import { tell } from "./ops-decide";

/**
 * A request to change one shift on one date to another shift. The
 * person asks (My shifts) or a manager asks for them; a branch manager
 * or HR signs off or declines, with a reason to decline. Nobody signs
 * off what they asked for themselves or what is about their own day.
 * After sign off the roster shows the new shift, tracked like any
 * change after publishing.
 */
const NONE = 0n as Fils;

const nameOf = (d: DemoData, id: string): string =>
  d.shifts.people.find((x) => x.id === id)?.name ?? id;

export const shiftLabel = (d: DemoData, id: string): string =>
  d.shifts.shifts.find((x) => x.id === id)?.label ?? id;

/** What the change would do: rules, extra pay, and coverage. */
export function changeCheck(d: DemoData, v: ShiftsView, tr: T, id: string,
  date: string, toShiftId: string): Check {
  const name = nameOf(d, id);
  const cell = cellFor(v, id, date);
  const fail = (key: "rot.cNoShift" | "rot.cSame"): Check => ({ ok: false,
    blocks: [tr(key, { name })], notes: [], cost: NONE, newGaps: [],
    placement: null });
  if (cell?.kind !== "shift") return fail("rot.cNoShift");
  if (cell.shiftId === toShiftId) return fail("rot.cSame");
  const blocks: string[] = [];
  if (cell.onLeave) blocks.push(tr("rot.cLeave", { name }));
  const pl = d.shifts.lib.placement(v.ctx, id, date, { shiftId: toShiftId,
    branchId: cell.branchId, asRole: cell.asRole, src: "edit" });
  blocks.push(...pl.added.filter((w) => w.hard || w.basis === "rule pack")
    .map((w) => w.text));
  const notes = pl.added.filter((w) => !w.hard && w.basis !== "rule pack")
    .map((w) => w.text);
  if (pl.newGaps.length > 0) {
    notes.push(tr("rot.cGap", { n: pl.newGaps.length }));
  }
  return { ok: blocks.length === 0, blocks, notes, cost: pl.cost,
    newGaps: pl.newGaps, placement: pl };
}

/** Where the person works, for who signs it off. */
export const branchOf = (d: DemoData, id: string): string =>
  d.shifts.people.find((x) => x.id === id)?.branchId ?? "hq";

/** The branch manager or HR, but never the one who asked or is asked. */
export const mayDecide = (d: DemoData, scope: Scope, c: ChangeReq):
  boolean => scope.canDecide(branchOf(d, c.employeeId)) &&
  c.by !== scope.me && c.employeeId !== scope.me;

export function askChangeOps(d: DemoData, ids: Ids, w: Doer, tr: T,
  c: Omit<ChangeReq, "id" | "by" | "on">): { id: string; ops: Op[] } {
  const id = ids.take("shch");
  const ops: Op[] = [{ k: "push", f: "changeReqs", v: item({ ...c, id,
    by: w.by, on: w.on }) }];
  if (c.employeeId !== w.by) {
    ops.push(tell(ids, c.employeeId, tr("rot.nAsked"), tr("rot.nBody", {
      day: d.shifts.lib.dayWord(c.date), from: shiftLabel(d, c.fromShiftId),
      to: shiftLabel(d, c.toShiftId) }), w.on));
  }
  return { id, ops: [...ops, ids.op()] };
}

const told = (d: DemoData, ids: Ids, w: Doer, tr: T, c: ChangeView,
  title: "rot.nSigned" | "rot.nDeclined", extra: string): Op[] =>
  [...new Set([c.by, c.employeeId])].map((who) => tell(ids, who, tr(title),
    tr("rot.nBody", { day: d.shifts.lib.dayWord(c.date), from: shiftLabel(
      d, c.fromShiftId), to: shiftLabel(d, c.toShiftId) }) + extra, w.on));

/** Sign off: the day goes to the new shift; the asker is told. */
export function signOffChangeOps(d: DemoData, v: ShiftsView, ids: Ids,
  w: Doer, tr: T, c: ChangeView): Op[] {
  const cell = cellFor(v, c.employeeId, c.date)!;
  return [...editOps(d, v, ids, w, c.employeeId, c.date, { shiftId:
    c.toShiftId, branchId: cell.branchId, asRole: cell.asRole,
  src: "edit" }), { k: "put", f: "changeDecided", key: c.id,
  v: { ...w, verdict: "sign-off", reason: "" } },
  ...told(d, ids, w, tr, c, "rot.nSigned", ""), ids.op()];
}

export function declineChangeOps(d: DemoData, ids: Ids, w: Doer, tr: T,
  c: ChangeView, reason: string): Op[] {
  return [{ k: "put", f: "changeDecided", key: c.id, v: { ...w,
    verdict: "decline", reason } },
  ...told(d, ids, w, tr, c, "rot.nDeclined", ` ${reason}`), ids.op()];
}

/** The audit line: a decline says a reason was given, never what it was. */
export const changeAudit = (d: DemoData, tr: T, c: ChangeReq,
  word: "asked" | "signed-off" | "declined" | "withdrawn") => {
  const said = tr(word === "asked" ? "rot.aChAsked"
    : word === "signed-off" ? "rot.aChSigned" : word === "declined"
      ? "rot.aChDeclined" : "rot.aChWithdrawn", { name: nameOf(d,
      c.employeeId), day: d.shifts.lib.dayWord(c.date), to: shiftLabel(d,
      c.toShiftId) });
  return audit(`time.shift-change-${word}`, word === "declined"
    ? `${said} ${tr("rot.aChGiven")}` : said, "shift", c.id,
  `${tr("rot.chgOne")}, ${d.shifts.lib.dayWord(c.date)}`, "shift-swap");
};
