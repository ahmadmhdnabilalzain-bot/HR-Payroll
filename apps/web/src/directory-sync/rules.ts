import {
  writesOfPlan,
  type DirDraft,
  type DirEvent,
} from "@payroll/engine";
import { openRunOf, runOf } from "./model";

/**
 * The rules of directory sync, as plain functions. A step that breaks
 * one is refused and leaves the log as it was, so no line is written
 * for it. Codes are stable; the words live in the i18n file.
 *
 * - The switch is the feature switch, passed in as `on`. HR and the
 *   General manager set the connector and the mapping and prepare a
 *   preview. IT alone signs off, declines and applies.
 * - Nothing applies without a sign-off, a dry run is never signed off
 *   or applied, and only one preview may wait at a time.
 */
export type DirWhy =
  | "DIR_OFF" | "DIR_ROLE" | "DIR_RUN_OPEN" | "DIR_NOT_PREPARED"
  | "DIR_DRY_RUN" | "DIR_NOT_SIGNED" | "DIR_NO_RUN" | "DIR_NOTHING"
  | "DIR_WRITES_MISMATCH";

export const canEdit = (role: string): boolean =>
  role === "hr" || role === "gm";

export const canSignOff = (role: string): boolean => role === "it";

/** The reason a step may not be added, or null when it may. `on` is the
 * feature switch: a step that needs the switch on is refused while off. */
export function whyNot(log: readonly DirEvent[], e: DirDraft, on: boolean)
  : DirWhy | null {
  switch (e.kind) {
    case "setting":
    case "mapping":
      return canEdit(e.role) ? null : "DIR_ROLE";
    case "prepare": {
      if (!canEdit(e.role)) return "DIR_ROLE";
      if (!on) return "DIR_OFF";
      return openRunOf(log) === null ? null : "DIR_RUN_OPEN";
    }
    case "signoff":
    case "decline": {
      if (!canSignOff(e.role)) return "DIR_ROLE";
      if (!on) return "DIR_OFF";
      const r = runOf(log, e.run);
      if (r === null) return "DIR_NO_RUN";
      if (r.status === "dry-run") return "DIR_DRY_RUN";
      return r.status === "prepared" ? null : "DIR_NOT_PREPARED";
    }
    case "apply": {
      if (!canSignOff(e.role)) return "DIR_ROLE";
      if (!on) return "DIR_OFF";
      const r = runOf(log, e.run);
      if (r === null) return "DIR_NO_RUN";
      if (r.status === "dry-run") return "DIR_DRY_RUN";
      if (r.status !== "signed-off") return "DIR_NOT_SIGNED";
      const want = writesOfPlan(r.prepare.plan);
      if (want.length === 0) return "DIR_NOTHING";
      return JSON.stringify(want) === JSON.stringify(e.writes)
        ? null : "DIR_WRITES_MISMATCH";
    }
  }
}
