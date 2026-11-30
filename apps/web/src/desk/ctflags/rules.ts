/**
 * THE RULE BOOK (LEDGER 24j): corporate tax expense rules, as we read
 * them. Every rule here was read in the official text on `READ_ON` and
 * carries its article number, the words it rests on and its source.
 * Nothing is added from memory: what could not be read is listed in
 * `NOT_VERIFIED` and is not built. A rule gives a question for the
 * finance team, never a conclusion, advice or a filing claim.
 *
 * Pure data and pure types: no React, no clock.
 */
export const READ_ON = "2026-11-30";

export interface Source {
  name: string;
  host: string;
  url: string;
  readOn: string;
  /** How far it binds: the law itself, or guidance that explains it. */
  standing: "law" | "guidance";
}

/** The consolidated text with its amendments (English, MoF). */
export const LAW: Source = { standing: "law", readOn: READ_ON,
  name: "Federal Decree-Law No. 47 of 2022 on the Taxation of " +
    "Corporations and Businesses, with its amendments up to " +
    "No. 28 of 2025 (English translation, not official)",
  host: "mof.gov.ae",
  url: "https://mof.gov.ae/wp-content/uploads/2026/01/" +
    "Federal-Decree-Law-No.-47-of-2022-and-its-amendments-en-v13.1.26.pdf" };

/** The same articles in the December 2022 text (cross-checked). */
export const LAW_2022: Source = { standing: "law", readOn: READ_ON,
  name: "Federal Decree-Law No. 47 of 2022 (unofficial translation, " +
    "as issued)",
  host: "mof.gov.ae",
  url: "https://mof.gov.ae/wp-content/uploads/2022/12/" +
    "Federal-Decree-Law-No.-47-of-2022-EN.pdf" };

/** Guidance, which says it is not legally binding. */
export const GUIDE: Source = { standing: "guidance", readOn: READ_ON,
  name: "Corporate Tax Guide: Determination of Taxable Income " +
    "(CTGDTI1), July 2024, sections 4.5.10.1 and 5.3.7",
  host: "tax.gov.ae",
  url: "https://tax.gov.ae/DataFolder/Files/Pdf/2024/" +
    "Determination%20of%20Taxable%20Income%20-%2031%2007%202024.pdf" };

/** What a rule does to a line: all of it, or only a share allowed. */
export type Effect = { kind: "full" } |
  { kind: "share"; allowedBps: number };

export interface Rule {
  id: string;
  /** Ledger expense accounts the rule reads (codes). */
  accounts: readonly string[];
  /** The ledger's own category tags the rule also reads. */
  tags: readonly string[];
  effect: Effect;
  article: string;
  /** The words of the article the rule rests on (verbatim, English). */
  quote: string;
  source: Source;
}

export const RULES: readonly Rule[] = [
  { id: "ct-33-2-fines", accounts: ["6230"], tags: ["fine"],
    effect: { kind: "full" }, article: "Article 33, clause 2",
    quote: "No deduction is allowed for: Fines and penalties, other " +
      "than amounts awarded as compensation for damages or breach " +
      "of contract.", source: LAW },
  { id: "ct-32-1-entertainment", accounts: ["6510"],
    tags: ["entertainment"],
    effect: { kind: "share", allowedBps: 5000 },
    article: "Article 32, clauses 1 and 2",
    quote: "a Taxable Person shall be allowed to deduct 50% (fifty " +
      "percent) of any entertainment, amusement, or recreation " +
      "expenditure incurred during a Tax Period ... for the purposes " +
      "of receiving and entertaining the Taxable Person's customers, " +
      "shareholders, suppliers or other business partners.",
    source: LAW },
  { id: "ct-33-1-gifts", accounts: ["6520"], tags: ["donation"],
    effect: { kind: "full" }, article: "Article 33, clause 1",
    quote: "No deduction is allowed for: Donations, grants or gifts " +
      "made to an entity that is not a Qualifying Public Benefit " +
      "Entity.", source: LAW },
];

/** Read, but no expense account of the chart carries it: not flagged. */
export interface Unapplied { id: string; article: string; quote: string;
  why: string; source: Source }

export const NOT_APPLIED: readonly Unapplied[] = [
  { id: "ct-33-3", article: "Article 33, clause 3", source: LAW,
    quote: "Bribes or other illicit payments.",
    why: "No account of the chart holds it; a payment of this kind " +
      "would not be coded to one." },
  { id: "ct-33-4", article: "Article 33, clause 4", source: LAW,
    quote: "Dividends, profit distributions or benefits of a similar " +
      "nature paid to an owner of the Taxable Person.",
    why: "A distribution is not an expense line of the chart." },
  { id: "ct-33-6", article: "Article 33, clause 6", source: LAW,
    quote: "Corporate Tax imposed on a Taxable Person under this " +
      "Decree-Law.",
    why: "The chart has no corporate tax expense account." },
];

/** Accounts read and deliberately not flagged, with the reason. */
export const NOT_FLAGGED: readonly { account: string; article: string;
  quote: string; source: Source }[] = [
  { account: "6530", article: "Guide, section 4.5.10.1",
    source: GUIDE,
    quote: "expenditure ... incurred for employee/staff " +
      "entertainment, such as staff parties, off-site events/" +
      "away-days or rewards for meeting performance targets, are " +
      "employee related expenses as opposed to entertainment " +
      "expenses and can be fully deducted" }];

/** Looked for and NOT verified: so not built. Listed in the spec too. */
export const NOT_VERIFIED: readonly string[] = [
  "Which bodies are Qualifying Public Benefit Entities (the decision " +
    "that lists them was not read)",
  "Other expenditure named by the Minister under Article 32, " +
    "clause 2(f) (no decision read)",
  "Other expenditure named by Cabinet under Articles 28(2)(d) and " +
    "33(9) (no decision read)",
  "Mixed-purpose spend and the fair-share rule of Article 28, " +
    "clause 3 (the proportion is a judgement, not built)",
  "Provisions for fines and penalties, and timing of a deduction " +
    "(not read)",
  "Whether a gift to a customer is entertainment or a gift " +
    "(the ledger cannot say; asked as a question)",
];

export const ruleOf = (id: string): Rule | undefined =>
  RULES.find((r) => r.id === id);
