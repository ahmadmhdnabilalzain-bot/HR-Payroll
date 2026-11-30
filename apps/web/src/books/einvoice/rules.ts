import type { BooksDraftEvent, BooksEvent } from "../types";

/**
 * Why a file import may not be logged, or null. Stable codes, each with
 * an English and an Arabic word in words.ts. A draft bill is not a
 * journal, so no period is involved; the one rule that matters is that
 * one bill is logged once.
 */
export function whyNotEinvoice(log: readonly BooksEvent[],
  e: BooksDraftEvent): string | null {
  if (e.kind !== "einvoice-import") return "einvoice-unknown";
  if (e.fileName.trim() === "" || e.fileName.length > 200) {
    return "einvoice-name";
  }
  if (!/^[0-9a-f]{64}$/.test(e.digest)) return "einvoice-digest";
  if (e.billId === "") return "einvoice-bill";
  if (!Number.isSafeInteger(e.findings) || e.findings < 0) {
    return "einvoice-count";
  }
  if (log.some((x) => x.kind === "einvoice-import" &&
    x.billId === e.billId)) return "einvoice-twice";
  return null;
}
