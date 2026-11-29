export { TERMS } from "./terms";
export type { GlossaryTerm, TermCategory, TermSource, TermStatus }
  from "./types";
export { FORBIDDEN_AR, FORBIDDEN_EN, foldArabic, matchesOf }
  from "./forbidden";
export type { ForbiddenGroup } from "./forbidden";
export { auditCatalogs, findingId, forbidden, leaks, placeholders,
  structure, textsOf, AR_PLURAL_FORMS, LATIN_OK } from "./audit";
export type { Allowance, AuditInput, AuditResult, Finding, Flat, Value }
  from "./audit";
export { ALLOW } from "./allow";
