// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../types";

const STAFF = ["manager", "employee"] as const;
const OFFICE = ["hr", "gm", "it"] as const;
const at = (...rest: string[]) => ({ section: "assist" as const, rest });

const ASK_WORDS = "assistant ask question answer rule help leave balance " +
  "payslip papers expiring requests team headcount";
const RULE_WORDS = "assistant rules documented how it works examples " +
  "who can ask";
const SCAN_WORDS = "receipt scan scanner expense claim draft merchant " +
  "vat total taxi meal paste text";

/**
 * The Assistant (documented rules over the person's own records), its
 * rules page and the receipt scanner. Staff reach them under Me (the
 * scanner also under Requests, beside expense claims); HR, the General
 * manager and the IT manager reach the Assistant under Reports. The IT
 * manager never gets a pay answer, and the scanner is for people who
 * make expense claims.
 */
export const AREAS: readonly Area[] = [
  { id: "assist.me", section: "me", group: "mine",
    label: { en: "Assistant", ar: "المساعد" },
    status: "live", archetype: "custom", roles: STAFF, route: at("ask"),
    keywords: ASK_WORDS },
  { id: "assist.reports", section: "reports", group: "analysis",
    label: { en: "Assistant", ar: "المساعد" },
    status: "live", archetype: "custom", roles: OFFICE, route: at("ask"),
    keywords: ASK_WORDS },
  { id: "assist.rules-me", section: "me", group: "mine",
    label: { en: "Assistant rules", ar: "قواعد المساعد" },
    status: "live", archetype: "LF", roles: STAFF, route: at("rules"),
    keywords: RULE_WORDS },
  { id: "assist.rules", section: "reports", group: "analysis",
    label: { en: "Assistant rules", ar: "قواعد المساعد" },
    status: "live", archetype: "LF", roles: OFFICE, route: at("rules"),
    keywords: RULE_WORDS },
  { id: "assist.scan", section: "me", group: "mine",
    label: { en: "Scan a receipt", ar: "امسح إيصالا" },
    status: "live", archetype: "custom", roles: STAFF, route: at("scan"),
    keywords: SCAN_WORDS },
  { id: "assist.scan-requests", section: "requests", group: "mine",
    label: { en: "Scan a receipt", ar: "امسح إيصالا" },
    status: "live", archetype: "custom", roles: STAFF, route: at("scan"),
    keywords: SCAN_WORDS },
];
