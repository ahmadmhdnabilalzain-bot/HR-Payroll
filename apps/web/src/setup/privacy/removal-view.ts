import {
  anonymisePerson,
  EngineError,
  type AnonymiseResult,
} from "@payroll/engine";
import type { PrivacyView } from "./common";
import { pseudonymNo, retentionOf } from "./removal-data";
import { say } from "./removal-words";

/** A stored pseudonym in the reader's language. */
export const shownPseudonym = (lang: "en" | "ar", pseudonym: string)
  : string => say(lang, "p.name", { n: pseudonymNo(pseudonym) });

export interface RemovalView extends AnonymiseResult {
  /** The pseudonym in the reader's language. */
  shown: string;
}

/**
 * What removal does to a person today, from the engine: the record
 * with the pseudonym and the report. The same figures before and after
 * the chain (the function is pure and idempotent), so the preview is
 * what removal will do. Null when the person is not in the data.
 */
export function removalReportOf(v: PrivacyView, employeeId: string)
  : RemovalView | null {
  const added = v.state.auditAdded.map((a) => ({ at: a.on,
    action: a.action, personId: a.subject.personId ?? null,
    summary: a.summary }));
  const p = v.src.person(employeeId, added);
  if (p === null) return null;
  try {
    const out = anonymisePerson(p, retentionOf(v.months),
      v.data.people.asOf);
    return { ...out, shown: shownPseudonym(v.lang, out.report.pseudonym) };
  } catch (e) {
    if (e instanceof EngineError) return null;
    throw e;
  }
}
