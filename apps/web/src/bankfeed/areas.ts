// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../nav/types";

/**
 * The bank feed status page. It sits in Reports under "Finance links"
 * beside the ledger's own pages, for HR and the General manager only;
 * the IT manager sees no pay and is outside. No count: a feed read is
 * not a decision, so "Waiting for a decision" never moves.
 */
export const AREAS: readonly Area[] = [
  { id: "ledger.feed", section: "reports", group: "finance",
    label: { en: "Bank feeds", ar: "موجزات البنك" },
    status: "live", archetype: "custom", roles: ["hr", "gm"], noIt: true,
    route: { section: "ledger", rest: ["feed"] },
    blurb: "Which bank feeds are on, what each last read, and what it " +
      "added to bank reconciliation.",
    keywords: "bank feed feeds demo statement lines read pull " +
      "duplicates skipped matched not connected reconciliation" },
];
