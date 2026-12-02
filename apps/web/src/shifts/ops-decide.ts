import type { DemoData } from "../demo/data/types";
import type { Edit } from "../demo/data/shifts-types";
import { item, type Op, type ShiftNote } from "../demo/shifts-state";
import {
  cellFor,
  type ClaimView,
  type OpenView,
  type ShiftsView,
  type SwapView,
} from "./model";
import { editOps, NOTE_HREF, shiftWord, type Doer, type Ids } from "./ops";

/** Open shifts and swaps: the manager's sign off and decline. */
export const tell = (ids: Ids, employeeId: string, title: string, body: string,
  on: string): Op => {
  const n: ShiftNote = { id: ids.take("shn"), employeeId, title, body, on,
    href: NOTE_HREF };
  return { k: "push", f: "notes", v: item(n) };
};

/** Sign off a claim: the shift goes on their roster, they are told. */
export function signOffClaimOps(d: DemoData, v: ShiftsView, ids: Ids,
  w: Doer, o: OpenView, c: ClaimView): Op[] {
  const p = d.shifts.people.find((x) => x.id === c.employeeId)!;
  const ops = editOps(d, v, ids, w, c.employeeId, o.date, { shiftId:
    o.shiftId, branchId: o.branchId, asRole: o.role, src: "open" });
  if (p.branchId !== o.branchId) {
    ops.push({ k: "push", f: "loans", v: item({ id: ids.take("ln"),
      employeeId: p.id, fromBranch: p.branchId, toBranch: o.branchId,
      from: o.date, to: o.date, note: o.reason, by: w.by, on: w.on }) });
  }
  ops.push({ k: "put", f: "openDecided", key: c.id, v: { ...w,
    employeeId: c.employeeId, verdict: "sign-off", reason: "" } },
  tell(ids, c.employeeId, "Your claim is signed off",
    `${d.shifts.lib.dayWord(o.date)}, ${shiftWord(d, o.shiftId)}.`, w.on),
  ids.op());
  return ops;
}

/** Decline a claim with its reason (kept on the record and told). */
export function declineClaimOps(d: DemoData, ids: Ids, w: Doer,
  o: OpenView, c: ClaimView, reason: string): Op[] {
  return [{ k: "put", f: "openDecided", key: c.id, v: { ...w,
    employeeId: c.employeeId, verdict: "decline", reason } },
  tell(ids, c.employeeId, "Your claim was declined",
    `${d.shifts.lib.dayWord(o.date)}, ${shiftWord(d, o.shiftId)}. ${reason}`,
    w.on),
  ids.op()];
}

/** Sign off a swap: each takes the other's shift; both are told. */
export function signOffSwapOps(d: DemoData, v: ShiftsView, ids: Ids,
  w: Doer, sw: SwapView): Op[] {
  const a = cellFor(v, sw.fromId, sw.date)!;
  const b = cellFor(v, sw.toId, sw.date)!;
  const take = (c: typeof a): Edit => ({ shiftId: c.shiftId,
    branchId: c.branchId, asRole: c.asRole, src: "swap" });
  const word = `${d.shifts.lib.dayWord(sw.date)}.`;
  return [...editOps(d, v, ids, w, sw.fromId, sw.date, take(b)),
    ...editOps(d, v, ids, w, sw.toId, sw.date, take(a)),
    { k: "put", f: "swapDecided", key: sw.id, v: { ...w,
      verdict: "sign-off", reason: "" } },
    tell(ids, sw.fromId, "Your swap is signed off", word, w.on),
    tell(ids, sw.toId, "Your swap is signed off", word, w.on), ids.op()];
}

/** Decline a swap with its reason (kept on the record and told). */
export function declineSwapOps(d: DemoData, ids: Ids, w: Doer,
  sw: SwapView, reason: string): Op[] {
  const word = `${d.shifts.lib.dayWord(sw.date)}. ${reason}`;
  return [{ k: "put", f: "swapDecided", key: sw.id, v: { ...w,
    verdict: "decline", reason } },
  tell(ids, sw.fromId, "Your swap was declined", word, w.on),
  tell(ids, sw.toId, "Your swap was declined", word, w.on), ids.op()];
}
