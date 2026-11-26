import { z } from "zod";
import { Id, listOf } from "../primitives";

/** Company-tagged VAT categories (Ruling 3); only one rate exists. */
export const VatTreatment = z.enum(["standard", "zero-rated", "exempt",
  "out-of-scope", "reverse-charge"]);
export type VatTreatment = z.infer<typeof VatTreatment>;

export const CategoryDirection = z.enum(["sale", "purchase", "both"]);
export type CategoryDirection = z.infer<typeof CategoryDirection>;

const Text = (max: number) => z.string().trim().min(1).max(max);

export const TaxCategoryCreate = z.object({
  code: z.string().regex(/^[a-z][a-z0-9-]{0,31}$/),
  name: Text(80),
  nameAr: Text(80).nullable(),
  treatment: VatTreatment,
  direction: CategoryDirection,
}).refine((c) => c.treatment !== "reverse-charge" ||
  c.direction === "purchase", { message: "reverse charge is a purchase",
  path: ["direction"] });
export type TaxCategoryCreate = z.infer<typeof TaxCategoryCreate>;

/** The treatment is fixed once created. */
export const TaxCategoryUpdate = z.object({
  name: Text(80).optional(),
  nameAr: Text(80).nullable().optional(),
  status: z.enum(["active", "retired"]).optional(),
});
export type TaxCategoryUpdate = z.infer<typeof TaxCategoryUpdate>;

export const TaxCategory = z.object({
  id: Id,
  code: z.string(),
  name: z.string(),
  nameAr: z.string().nullable(),
  treatment: VatTreatment,
  direction: CategoryDirection,
  status: z.enum(["active", "retired"]),
  inUse: z.boolean(),
});
export type TaxCategory = z.infer<typeof TaxCategory>;

export const TaxCategoryList = listOf(TaxCategory);
