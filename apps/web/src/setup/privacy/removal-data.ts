import type { Handling, RetentionSetting } from "@payroll/engine";

/**
 * What removal on request does to each kind of data in the register
 * (`privacyCategories`): identity details are replaced by the
 * pseudonym, health papers are removed, and pay, documents and time
 * records are kept until the retention date, then the retention run
 * removes them. A kind not listed here is kept (the safe side).
 */
export const CATEGORY_HANDLING: Readonly<Record<string, Handling>> = {
  identity: "anonymise",
  pay: "keep",
  health: "remove",
  documents: "keep",
  time: "keep",
};

export const handlingOf = (categoryId: string): Handling =>
  CATEGORY_HANDLING[categoryId] ?? "keep";

/** The engine's retention setting from the months on the Privacy and
 * retention page: pay records follow "Pay and bank", legal records
 * follow "Documents". */
export function retentionOf(months: Readonly<Record<string, number>>)
  : RetentionSetting {
  return { payMonths: months["pay"] ?? 60,
    legalMonths: months["documents"] ?? 60 };
}

/** "0042" from "Former employee 0042", for the Arabic wording. */
export const pseudonymNo = (pseudonym: string): string =>
  pseudonym.replace(/\D/g, "");
