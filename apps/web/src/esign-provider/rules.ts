import type { EpDraft, EpEvent } from "./state";
import { envelopeOf, settingOf, signedOf } from "./model";

/**
 * Why a draft is refused: a stable code, never free text. A refused
 * draft changes nothing and writes no audit line. A send is never
 * refused here: a send that cannot go is kept in the built-in way.
 */
export type Why = "NO_CHANGE" | "NO_DOC" | "NO_ENVELOPE" | "ALREADY_SIGNED";

export function whyNot(log: readonly EpEvent[], e: EpDraft): Why | null {
  if (e.kind === "setting") {
    return settingOf(log).enabled === e.enabled ? "NO_CHANGE" : null;
  }
  if (e.kind === "send") return e.docId === "" ? "NO_DOC" : null;
  if (envelopeOf(log, e.envelopeId) === null) return "NO_ENVELOPE";
  return signedOf(log, e.envelopeId) !== null ? "ALREADY_SIGNED" : null;
}
