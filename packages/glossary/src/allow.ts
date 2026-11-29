import type { Allowance } from "./audit";

/**
 * Gaps the audit accepts, each with its reason. Only a word that has
 * two meanings in Arabic (a homograph) or a Latin word that is meant
 * to stay Latin goes here; a real gap goes in the baseline instead, to
 * be fixed. A reason is mandatory; an entry that no longer matches a
 * gap fails the test, so this list cannot go stale.
 */
export const ALLOW: readonly Allowance[] = [
  { kind: "english-only", key: "common.english",
    reason: "The language's name written in its own language." },
  { kind: "english-only", key: "tpl.downloadXlsx",
    reason: "A product name and a file type, Latin in Arabic too." },
  { kind: "ar-approved", key: "errors.CONSENT_REQUIRED",
    reason: "موافقتك here is the person's consent to a notice, not " +
      "an approval of a request." },
];
