// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../types";

/**
 * Documents: the finder behind "any document can be opened"
 * (apps/web/src/docs). One area per bar word the roles have: People
 * for HR, the GM and IT, Me for staff and line managers. What each
 * person may open is decided inside (docs/access.ts), not here.
 */
export const AREAS: readonly Area[] = [
  { id: "people.documents-all", section: "people", group: "papers",
    label: { en: "Documents", ar: "المستندات" }, status: "live",
    archetype: "LF", roles: ["hr", "gm", "it"],
    route: { section: "doc" },
    keywords: "documents open file passport visa emirates id labour " +
      "card insurance contract licence payslip letter receipt view" },
  { id: "me.documents-all", section: "me", group: "mine",
    label: { en: "All my documents", ar: "كل مستنداتي" }, status: "live",
    archetype: "LF", roles: ["manager", "employee"],
    route: { section: "doc" },
    keywords: "documents open file passport visa emirates id contract " +
      "payslip letter policy view" },
];
