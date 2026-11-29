import { z } from "zod";
import { TaxCodeKey } from "./ledger-chart";
import { text } from "./primitives";

/**
 * Tax codes of the ledger (spec 3.7): the treatment of a line, never a
 * rate. The rate is read from the engine rule pack; no figure is stored
 * here or in the database. `undetermined` is a code a person must
 * resolve to a decided treatment before a line can post as decided
 * (government and PRO fees start there; the rulebook says never infer
 * it). Plan 12's `tax_categories` is a different table (the VAT
 * register); this one is the ledger's own (Appendix D2).
 */
export const TaxTreatment = z.enum(["standard", "zero", "exempt",
  "out-of-scope", "reverse-charge", "import", "undetermined"]);
export type TaxTreatment = z.infer<typeof TaxTreatment>;

export const DecidedTreatment = TaxTreatment.exclude(["undetermined"]);
export type DecidedTreatment = z.infer<typeof DecidedTreatment>;

/** Which side of a document the code may be used on. */
export const TaxDirection = z.enum(["input", "output", "both"]);
export type TaxDirection = z.infer<typeof TaxDirection>;

/** A VAT 201 box key, for reference only (a label, not a figure). */
export const VatBoxKey = z.string().regex(/^[a-z0-9][a-z0-9-]{0,23}$/);

export const TaxCode = z.strictObject({
  code: TaxCodeKey,
  name: text(1, 80),
  nameAr: text(1, 80),
  nameArReviewed: z.boolean(),
  direction: TaxDirection,
  treatment: TaxTreatment,
  boxes: z.array(VatBoxKey).max(8),
});
export type TaxCode = z.infer<typeof TaxCode>;

/** The seed list: unique codes, exactly one `undetermined`. */
export const TaxCodeSet = z.array(TaxCode).min(1).max(40)
  .superRefine((list, ctx) => {
    const seen = new Set<string>();
    list.forEach((c, i) => {
      if (seen.has(c.code)) {
        ctx.addIssue({ code: "custom", path: [i, "code"],
          message: `duplicate tax code ${c.code}` });
      }
      seen.add(c.code);
    });
    const open = list.filter((c) => c.treatment === "undetermined");
    if (open.length !== 1) {
      ctx.addIssue({ code: "custom", path: [],
        message: "exactly one undetermined code is required" });
    }
  });
export type TaxCodeSet = z.infer<typeof TaxCodeSet>;
