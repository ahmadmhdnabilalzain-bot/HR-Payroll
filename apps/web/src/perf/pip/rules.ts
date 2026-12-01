import type { Role } from "../../demo/state";
import type { PipPlan } from "./state";

/**
 * Who may see, open and act on a plan, in one place. The screens and
 * the reducer both ask here, so a seat cannot see or do more on screen
 * than the reducer lets it do. Pure: the line manager is stored on the
 * plan when it is opened (`managerId`), so no rule reads the org chart.
 */

/** The person acting: their id and the seat they act from. */
export interface Who { by: string; role: Role }

export type SignStep = "manager" | "hr";

/** Why a sign-off is refused, as a key the words file explains. */
export type SignBlock = "not-closed" | "author" | "again" | "same" |
  "order" | "not-allowed";

/** The employee, their line manager, HR and the General manager may
 * see a plan. Nobody else: not a peer, not another manager, not IT. */
export function seesPlan(p: PipPlan, w: Who): boolean {
  if (w.role === "hr" || w.role === "gm") return true;
  if (w.role === "employee") return p.employeeId === w.by;
  if (w.role === "manager") return p.managerId === w.by;
  return false;
}

/** HR, or the line manager of this employee, may open a plan. Nobody
 * opens a plan about themselves. */
export function mayOpen(employeeId: string, managerId: string | null,
  w: Who): boolean {
  if (employeeId === w.by) return false;
  if (w.role === "hr") return true;
  return w.role === "manager" && managerId !== null && managerId === w.by;
}

/** Who keeps the plan's goals, reviews and outcome: HR, or the line
 * manager it was opened under. */
export function mayManage(p: PipPlan, w: Who): boolean {
  if (w.role === "hr") return true;
  return w.role === "manager" && p.managerId === w.by;
}

/** Only the employee acknowledges the plan and writes the reply. */
export function mayAnswer(p: PipPlan, w: Who): boolean {
  return w.role === "employee" && p.employeeId === w.by;
}

/** The sign-off chain: the manager step first (the line manager or the
 * General manager), then the HR step (HR or the General manager). The
 * author never signs; nobody signs two steps; the outcome comes first. */
export function signBlock(p: PipPlan, step: SignStep, w: Who)
  : SignBlock | null {
  if (p.outcome === null) return "not-closed";
  if (p.signoffs.some((x) => x.step === step)) return "again";
  if (w.by === p.openedBy) return "author";
  if (p.signoffs.some((x) => x.by === w.by)) return "same";
  if (step === "manager") {
    const ok = w.role === "gm" ||
      (w.role === "manager" && p.managerId === w.by);
    return ok ? null : "not-allowed";
  }
  if (!p.signoffs.some((x) => x.step === "manager")) return "order";
  return w.role === "hr" || w.role === "gm" ? null : "not-allowed";
}
