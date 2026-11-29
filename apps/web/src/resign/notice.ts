import {
  calculateNotice,
  EMPLOYMENT_PACKS,
  EngineError,
  settlementDueDate,
} from "@payroll/engine";
import type { DemoData } from "../demo/data/types";
import type { T } from "../i18n/t";

/**
 * The notice of a resignation, from the engine's own function
 * (`calculateNotice`, kind "resignation") and its employment rule
 * pack: the contract's notice days (30 to 90 allowed by the pack), the
 * last working day (the day notice is given plus those days, our
 * choice in the pack: counted from the day after) and the day the
 * final dues are due. The contract's days are the demo data's own,
 * set by grade (30 up to grade 4, 60 for 5 to 7, 90 for the heads).
 * Nothing is typed here, so a change in the pack moves every date.
 *
 * Pure: the day notice is given is passed in (the demo's own today).
 */
export type Notice =
  | { ok: true; noticeDays: number; lastDay: string; payBy: string;
    contractDays: number }
  | { ok: false; why: "probation" | "no-record" | "rule"; text: string };

export function noticeFor(d: DemoData, employeeId: string, givenOn: string,
  t: T): Notice {
  const p = d.workforce.seed.people.find((x) => x.id === employeeId);
  if (p === undefined) {
    return { ok: false, why: "no-record",
      text: t("resign.noticeNoRecord") };
  }
  try {
    const n = calculateNotice({ kind: "resignation",
      joiningDate: p.joiningDate, noticeGivenDate: givenOn,
      probationEndDate: p.probationEndDate,
      contractNoticeDays: p.contractNoticeDays, agreedNoticeDays: null },
    EMPLOYMENT_PACKS).value;
    return { ok: true, noticeDays: n.noticeDays, lastDay: n.lastWorkingDate,
      payBy: n.settlementDueDate, contractDays: p.contractNoticeDays };
  } catch (e) {
    if (e instanceof EngineError && e.code === "EXIT_KIND_IN_PROBATION") {
      return { ok: false, why: "probation",
        text: t("resign.noticeProbation") };
    }
    return { ok: false, why: "rule", text: t("resign.noticeRule") };
  }
}

/** The day the final dues are due for a last working day (the pack's
 * settlement rule), or "" when the pack has no rule for that day. */
export function dueFor(lastDay: string): string {
  try {
    return settlementDueDate(lastDay, EMPLOYMENT_PACKS).value;
  } catch {
    return "";
  }
}
