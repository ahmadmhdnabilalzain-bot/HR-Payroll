import { allAssets, type HeldAsset } from "../../it/model";
import { addDaysIso, isOffice, type DeskCtx, type Viewer } from "../ctx";
import { ACCESS_SYSTEMS, type AccessSystem } from "../data";
import { deskOn } from "../flags";
import { entriesOf, type DeskSlice } from "../log";
import { IDEA } from "./id";

export { IDEA };

/** HR and the General manager, and the IT manager who closes the
 * systems. No pay is read here. */
export const mayOpen = (v: Viewer): boolean => !v.readOnly &&
  (isOffice(v) || v.role === "it");

/** How long after the last day a leaver stays on the list (days). */
export const KEEP_DAYS = 90;

export type SystemState = "closed" | "open";

export interface SystemRow {
  system: AccessSystem;
  state: SystemState;
  /** The day it was marked closed. */
  closedOn: string | null;
}

export interface Leaver {
  employeeId: string;
  name: string;
  role: string;
  lastDay: string;
  /** "leaving": the last day is today or later. */
  stage: "leaving" | "left";
  systems: SystemRow[];
  open: number;
  /** Company equipment IT still shows as held. */
  equipment: HeldAsset[];
  /** The task booked for IT, or null. */
  reviewTaskId: string | null;
  /** Past the last day with a system still open. */
  late: boolean;
}

/** The people who are leaving or left in the last 90 days, with the
 * company-owned systems they must lose. Read from the exit records and
 * the IT records; written only to the desk log. */
export function leaversOf(c: DeskCtx, s: DeskSlice): Leaver[] {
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
  const closed = entriesOf(s, IDEA, "access-close");
  const reviews = entriesOf(s, IDEA, "access-review");
  // IT's equipment list is read only while the IT module is on.
  const held = deskOn("it")
    ? allAssets(c.d, c.s).filter((a) => !a.returned) : [];
  return [...days].map(([employeeId, lastDay]): Leaver => {
    const systems = ACCESS_SYSTEMS.map((system): SystemRow => {
      const hit = closed.filter((e) => e.ref === employeeId &&
        e.data["system"] === system.id).at(-1);
      return { system, state: hit === undefined ? "open" : "closed",
        closedOn: hit?.on ?? null };
    });
    const open = systems.filter((x) => x.state === "open").length;
    const review = reviews.filter((e) => e.ref === employeeId).at(-1);
    const p = c.person(employeeId);
    return { employeeId, name: c.name(employeeId),
      role: p?.role.en ?? "", lastDay,
      stage: lastDay >= c.asOf ? "leaving" : "left", systems, open,
      equipment: held.filter((a) => a.employeeId === employeeId),
      reviewTaskId: review === undefined ? null
        : String(review.data["taskId"]),
      late: lastDay < c.asOf && open > 0 };
  }).sort((a, b) => a.lastDay.localeCompare(b.lastDay) ||
    a.employeeId.localeCompare(b.employeeId));
}

/** The task that asks IT to close what is open, in plain words. */
export function reviewTask(l: Leaver, today: string): { title: string;
  dueDate: string; note: string } {
  const open = l.systems.filter((x) => x.state === "open");
  return { title: `Close company access for ${l.name}`,
    dueDate: l.lastDay < today ? today : l.lastDay,
    note: `Still open: ${open.map((x) => x.system.name).join("; ")}. ` +
      "Company systems only; check shared files the person owned and " +
      "move them to their manager." };
}
