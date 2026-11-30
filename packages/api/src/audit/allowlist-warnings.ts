/**
 * Audit keys of the warnings feature (LEDGER 24ce): the case reference
 * and words only. Never a name, a breach, a reason, a statement or a
 * letter word: the IT seat reads the trail. A case is found by its
 * entity id; a person's own history by the case, not by the audit data.
 */
type Check = (v: unknown) => boolean;

const WORD = /^[a-z][a-z-]{0,39}$/;
const REFERENCE = /^WRN-\d{4}-\d{4,6}$/;

const word: Check = (v) => typeof v === "string" && WORD.test(v);

export const WARNING_AUDIT_CHECKS: Record<string, Check> = {
  warningRef: (v) => typeof v === "string" && REFERENCE.test(v),
  ruleId: word,
  rung: word,
  sanctionKind: word,
  checkStatus: word,
  settingsVersion: (v) => Number.isSafeInteger(v),
  decision: word,
};
