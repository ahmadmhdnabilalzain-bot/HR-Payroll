/**
 * How an Arabic term is known:
 * - sourced: the Arabic is taken from an official Arabic text; the
 *   exact quote and the page that was opened are on the entry.
 * - product-decision: the product's own choice of word, not a term of
 *   any text. It carries no legal quote and `avoid` lists the words
 *   that must not creep in.
 * - unverified: no official Arabic text was opened for this term. The
 *   `ar` field is null, or holds the word the catalogue uses today,
 *   which is then NOT a finding: nobody has confirmed it.
 */
export type TermStatus = "sourced" | "product-decision" | "unverified";

export type TermCategory = "pay" | "leave" | "legal" | "decision" |
  "finance" | "body";

/** One official page that was opened, and the exact words read. */
export interface TermSource {
  /** The authority and the text, e.g. "Federal Decree-Law 33/2021". */
  readonly text: string;
  /** Where in the text: an article, a heading, a page. */
  readonly where: string;
  /** The page that was opened (the Arabic one). */
  readonly url: string;
  /** Exact Arabic, copied from the opened page. */
  readonly quote: string;
}

export interface GlossaryTerm {
  readonly id: string;
  readonly en: string;
  readonly category: TermCategory;
  readonly status: TermStatus;
  /** The Arabic term; null when none is confirmed. */
  readonly ar: string | null;
  /** What the catalogue uses today, for an unverified term. */
  readonly catalogueToday?: string;
  readonly sources: readonly TermSource[];
  /** Arabic words that must not be used for this concept. */
  readonly avoid?: readonly string[];
  readonly note?: string;
}
