import { hrefOf } from "../../demo/route";
import { allAssets, type HeldAsset } from "../../it/model";
import { rowsOf } from "../../resign/model";
import { addDaysIso, isOffice, type DeskCtx, type Viewer } from "../ctx";
import { ACCESS_SYSTEMS, type AccessSystem } from "../data";
import { deskOn } from "../flags";
import { entriesOf, type DeskEntry, type DeskSlice } from "../log";
import { IDEA as ACCESS_IDEA } from "../access/id";
import { IDEA } from "./id";
import { KEEP_DAYS, LOG_SYSTEMS, PLAN, type Plan, type StepKind }
  from "./seed";

export { IDEA };

/** HR and the General manager see every step; the IT manager sees the
 * system steps and the name and role of the leaver, no pay and nothing
 * from the contract or the resignation. Read-only seats see none. */
export const mayOpen = (v: Viewer): boolean => !v.readOnly &&
  (isOffice(v) || v.role === "it");

export interface Step {
  id: string;
  kind: StepKind;
  system: AccessSystem | null;
  offset: number;
  due: string;
  /** The entry that marked it done, or null while it is open. */
  done: DeskEntry | null;
  /** Closed in the access review rather than here. */
  viaAccess: boolean;
  late: boolean;
}

export interface Leaver {
  employeeId: string;
  name: string;
  role: string;
  lastDay: string;
  stage: "leaving" | "left";
  steps: Step[];
  open: number;
  late: number;
  equipment: HeldAsset[];
  /** The record that holds the contract terms, or null for IT. */
  contractHref: string | null;
  contractIsResignation: boolean;
  /** The task booked for the handover, or null. */
  handoverTask: string | null;
  managerId: string;
}

/** The seats' rule: does this person see and mark this step? */
export const mayMark = (v: Viewer, k: StepKind): boolean =>
  isOffice(v) || (v.role === "it" &&
    PLAN.find((p) => p.kind === k)?.it === true);

/** The step ids of a leaver, in the order shown. */
export function stepIds(): { id: string; kind: StepKind;
  system: AccessSystem | null; plan: Plan }[] {
  const out: { id: string; kind: StepKind; system: AccessSystem | null;
    plan: Plan }[] = [];
  for (const plan of PLAN) {
    if (plan.kind === "revoke") {
      for (const system of ACCESS_SYSTEMS) {
        out.push({ id: `revoke.${system.id}`, kind: plan.kind, system,
          plan });
      }
    } else if (plan.kind === "logcheck") {
      for (const system of ACCESS_SYSTEMS.filter((x) =>
        LOG_SYSTEMS.includes(x.id))) {
        out.push({ id: `logcheck.${system.id}`, kind: plan.kind, system,
          plan });
      }
    } else {
      out.push({ id: plan.kind, kind: plan.kind, system: null, plan });
    }
  }
  return out;
}

/** Everyone leaving or recently left, from the leaving list, the staff
 * file and the resignation records; written only to the desk log. */
function lastDays(c: DeskCtx): Map<string, string> {
  const days = new Map<string, string>();
  for (const l of c.d.moves.leavers()) {
    days.set(l.employeeId, l.lastWorkingDay.iso);
  }
  const cutoff = addDaysIso(c.asOf, -KEEP_DAYS);
  for (const p of c.everyone) {
    if (p.leftOn !== null && p.leftOn >= cutoff && !days.has(p.id)) {
      days.set(p.id, p.leftOn);
    }
  }
  for (const r of rowsOf(c.d, c.s)) {
    if (r.progress.phase === "withdrawn" || r.progress.phase === "declined"
      || days.has(r.employeeId) || r.lastDay < cutoff) continue;
    days.set(r.employeeId, r.lastDay);
  }
  return days;
}

export function leaversOf(c: DeskCtx, s: DeskSlice): Leaver[] {
  const marked = entriesOf(s, IDEA, "ip-step");
  const closed = entriesOf(s, ACCESS_IDEA, "access-close");
  const tasks = entriesOf(s, IDEA, "ip-handover");
  const held = deskOn("it")
    ? allAssets(c.d, c.s).filter((a) => !a.returned) : [];
  const resign = new Map(rowsOf(c.d, c.s).map((r) =>
    [r.employeeId, r.id]));
  return [...lastDays(c)].map(([employeeId, lastDay]): Leaver => {
    const steps = stepIds().map(({ id, kind, system, plan }): Step => {
      const mine = marked.filter((e) => e.ref === employeeId &&
        e.data["step"] === id).at(-1) ?? null;
      const viaAcc = mine === null && kind === "revoke" &&
        closed.some((e) => e.ref === employeeId &&
          e.data["system"] === system?.id);
      const due = addDaysIso(lastDay, plan.offset);
      return { id, kind, system, offset: plan.offset, due, done: mine,
        viaAccess: viaAcc, late: mine === null && !viaAcc && due < c.asOf };
    });
    const task = tasks.filter((e) => e.ref === employeeId).at(-1);
    const rid = resign.get(employeeId);
    return { employeeId, name: c.name(employeeId),
      role: c.person(employeeId)?.role.en ?? "", lastDay,
      stage: lastDay >= c.asOf ? "leaving" : "left", steps,
      open: steps.filter(isOpen).length,
      late: steps.filter((x) => x.late).length,
      equipment: held.filter((a) => a.employeeId === employeeId),
      contractHref: rid === undefined ? hrefOf("people", employeeId)
        : hrefOf("resign", rid), contractIsResignation: rid !== undefined,
      handoverTask: task === undefined ? null
        : String(task.data["taskId"] ?? ""),
      managerId: c.person(employeeId)?.approverId ?? "" };
  }).sort((a, b) => a.lastDay.localeCompare(b.lastDay) ||
    a.employeeId.localeCompare(b.employeeId));
}

export const isOpen = (x: Step): boolean => x.done === null && !x.viaAccess;

/** What the seat sees: the IT manager gets the system steps only, and
 * not the contract or resignation links. */
export function forViewer(list: readonly Leaver[], v: Viewer): Leaver[] {
  if (isOffice(v)) return [...list];
  return list.map((l) => {
    const steps = l.steps.filter((x) => mayMark(v, x.kind));
    return { ...l, steps, open: steps.filter(isOpen).length,
      late: steps.filter((x) => x.late).length, contractHref: null,
      handoverTask: null };
  });
}

export interface Totals { leavers: number; open: number; late: number;
  clear: number }

export function totals(list: readonly Leaver[]): Totals {
  return { leavers: list.length,
    open: list.reduce((n, x) => n + x.open, 0),
    late: list.reduce((n, x) => n + x.late, 0),
    clear: list.filter((x) => x.open === 0).length };
}

/** The handover task falls due a week before the last day, never in
 * the past. */
export function handoverDue(l: Leaver, today: string): string {
  const due = l.steps.find((x) => x.kind === "handover")?.due ?? l.lastDay;
  return due < today ? today : due;
}
