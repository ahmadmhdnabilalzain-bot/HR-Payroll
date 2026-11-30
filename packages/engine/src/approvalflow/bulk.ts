import { EngineError } from "../errors";
import { formatAed, type Fils } from "../money";
import type { FlowRules } from "./rules";
import { problem, type Problem } from "./types";

/**
 * Bulk sign-off: the approver ticks several waiting requests and decides
 * them together. Each request is still decided on its own, with every
 * check of a single decision; one refusal never stops the others and is
 * reported by name. Pure parts here; the amounts come from the stored
 * requests, never from the form.
 */
export interface BulkCaps { maxItem: Fils; maxTotal: Fils }

/** The approver's caps: their role's own where set, else the company's. */
export function bulkCaps(
  company: BulkCaps,
  roleCaps: Readonly<Record<string, BulkCaps>> | null,
  roleKey: string,
): BulkCaps {
  return roleCaps?.[roleKey] ?? company;
}

export interface BulkItem {
  id: string;
  /** What the person knows it by (a number or reference). */
  ref: string;
  subjectType: string;
  amount: Fils;
}

export interface BulkOutcome {
  id: string;
  ref: string;
  outcome: "APPROVED" | "REFUSED";
  reason?: Problem;
}

/**
 * Splits the ticked requests into those bulk may decide and those it
 * refuses by name. Refuses the whole run (BULK_OVER_TOTAL) when the
 * allowed ones add up to more than the total cap.
 */
export function screenBulk(
  items: readonly BulkItem[],
  caps: BulkCaps,
  rules: Pick<FlowRules, "neverBulk">,
): { allowed: BulkItem[]; refused: BulkOutcome[] } {
  const allowed: BulkItem[] = [];
  const refused: BulkOutcome[] = [];
  for (const item of items) {
    const reason = rules.neverBulk.has(item.subjectType)
      ? problem("BULK_NEVER")
      : item.amount > caps.maxItem
        ? problem("BULK_OVER_ITEM", { amount: formatAed(item.amount),
          limit: formatAed(caps.maxItem) })
        : null;
    if (reason) {
      refused.push({ id: item.id, ref: item.ref, outcome: "REFUSED",
        reason });
    } else {
      allowed.push(item);
    }
  }
  const total = allowed.reduce((sum, i) => sum + i.amount, 0n) as Fils;
  if (total > caps.maxTotal) {
    throw new EngineError("BULK_OVER_TOTAL", "bulk total over the cap", {
      total: formatAed(total), limit: formatAed(caps.maxTotal) });
  }
  return { allowed, refused };
}

/** The requests to decide: unique, non-blank, within the limit. */
export function bulkSelection(
  ids: readonly string[],
  settings: { enabled: boolean; max: number },
): string[] {
  if (!settings.enabled) {
    throw new EngineError("BULK_OFF", "bulk sign-off is switched off");
  }
  const unique = [...new Set(ids.map((id) => id.trim()).filter(Boolean))];
  if (unique.length === 0) {
    throw new EngineError("BULK_NONE", "nothing was ticked");
  }
  if (unique.length > settings.max) {
    throw new EngineError("BULK_TOO_MANY", "too many ticked",
      { max: String(settings.max) });
  }
  return unique;
}

/** Counts for the summary line: done, total and the refused ones. */
export function bulkCounts(outcomes: readonly BulkOutcome[]): {
  done: number;
  total: number;
  refused: BulkOutcome[];
} {
  return {
    done: outcomes.filter((o) => o.outcome === "APPROVED").length,
    total: outcomes.length,
    refused: outcomes.filter((o) => o.outcome === "REFUSED"),
  };
}
