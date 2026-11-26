import { z } from "zod";
import { Id, IsoDate, Money } from "../primitives";
import { Trn } from "../receipts";
import { TAX_NOT_ADVICE, TRN_FORMAT_NOTE } from "./statements";

/** VAT return period length in months (the company's own choice). */
export const PeriodMonths = z.union([z.literal(1), z.literal(3)]);
export type PeriodMonths = z.infer<typeof PeriodMonths>;

/** Product codes for the seven emirates (VAT 201 Box 1 rows). */
export const Emirate = z.enum(["AZ", "DU", "SH", "AJ", "UQ", "RK", "FU"]);
export type Emirate = z.infer<typeof Emirate>;

const Text = (max: number) => z.string().trim().min(1).max(max);

export const ExpenseCategoryMapping = z.object({
  expenseCategoryId: Id,
  taxCategoryId: Id,
});

const fields = {
  legalName: Text(200),
  legalNameAr: Text(200).nullable(),
  trn: Trn.nullable(),
  vatRegisteredFrom: IsoDate.nullable(),
  firstPeriodStart: IsoDate.nullable(),
  periodMonths: PeriodMonths.nullable(),
  defaultEmirate: Emirate.nullable(),
  taxGroupMember: z.boolean(),
  tradeLicenceNumber: Text(60).nullable(),
  /** The member's own TIN when `taxGroupMember`. */
  einvoicingTin: z.string().regex(/^\d{10}$/).nullable(),
  lastAccountingPeriodEnd: IsoDate.nullable(),
  lastAccountingPeriodRevenue: Money.nullable(),
  holidays: z.array(IsoDate).max(60)
    .refine((h) => new Set(h).size === h.length, "holidays repeat"),
  expenseCategoryMap: z.array(ExpenseCategoryMapping).max(200),
};

type BodyShape = { firstPeriodStart: string | null };
const dayOne = (b: BodyShape) =>
  b.firstPeriodStart === null || b.firstPeriodStart.endsWith("-01");
const DAY_ONE = { message: "the first period starts on day 1",
  path: ["firstPeriodStart"] };

export const TaxProfileBody = z.object(fields).refine(dayOne, DAY_ONE);
export type TaxProfileBody = z.infer<typeof TaxProfileBody>;

export const TaxProfile = z.object({
  ...fields,
  version: z.number().int().min(0),
  tin: z.string().nullable(),
  trnNote: z.literal(TRN_FORMAT_NOTE),
  note: z.literal(TAX_NOT_ADVICE),
});
export type TaxProfile = z.infer<typeof TaxProfile>;

export const TaxProfileUpdate = z.object({
  ...fields,
  expectedVersion: z.number().int().min(0),
}).refine(dayOne, DAY_ONE);
export type TaxProfileUpdate = z.infer<typeof TaxProfileUpdate>;
