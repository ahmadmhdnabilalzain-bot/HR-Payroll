import { daysBetween } from "../dates";

/**
 * The duplicate check for a bill (spec 3.15 step 5), pure. Three
 * kinds, each a warning that blocks a submit until a person overrides
 * it with a reason; none of them deletes or merges anything.
 *
 * - `same-file`: the same file bytes (SHA-256) were read before;
 * - `same-number`: the same supplier, document number and total;
 * - `near`: the same supplier and total within a window of days.
 */
export type DuplicateKind = "same-file" | "same-number" | "near";

export interface BillKey {
  id: string;
  supplierId: string;
  number: string | null;
  /** Gross in fils, as the document prints it. */
  total: bigint;
  issueDate: string | null;
  fileSha256: string | null;
  /**
   * False for a draft: it is not on file yet, so it can be the same
   * file but is not a bill to match by number or by total. Default true.
   */
  committed?: boolean;
}

export interface Duplicate {
  kind: DuplicateKind;
  /** The earlier bill it matches. */
  of: string;
}

/** Days either side of the issue date for a near match. */
export const NEAR_WINDOW_DAYS = 14;

const norm = (n: string | null): string =>
  (n ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");

/**
 * What the candidate duplicates among earlier bills. The candidate
 * itself (same id) is skipped. A bill with no number cannot match by
 * number; one with no date cannot match near.
 */
export function findDuplicates(candidate: BillKey,
  earlier: readonly BillKey[], windowDays: number = NEAR_WINDOW_DAYS):
  Duplicate[] {
  const out: Duplicate[] = [];
  const seen = new Set<string>();
  const push = (kind: DuplicateKind, of: string) => {
    const k = `${kind}|${of}`;
    if (!seen.has(k)) {
      seen.add(k);
      out.push({ kind, of });
    }
  };
  for (const e of earlier) {
    if (e.id === candidate.id) continue;
    if (candidate.fileSha256 !== null &&
      e.fileSha256 === candidate.fileSha256) push("same-file", e.id);
    if (e.committed === false) continue;
    if (e.supplierId !== candidate.supplierId) continue;
    const sameNumber = norm(candidate.number) !== "" &&
      norm(e.number) === norm(candidate.number);
    if (sameNumber && e.total === candidate.total) {
      push("same-number", e.id);
      continue;
    }
    if (e.total === candidate.total && candidate.issueDate !== null &&
      e.issueDate !== null && Math.abs(daysBetween(e.issueDate,
        candidate.issueDate)) <= windowDays) push("near", e.id);
  }
  return out;
}
