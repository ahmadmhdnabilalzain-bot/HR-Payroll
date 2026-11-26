import { z } from "zod";
import { IsoDate } from "../primitives";
import { TAX_NOT_ADVICE } from "./statements";

export const RuleStatusSchema = z.enum(["official", "secondary",
  "convention", "hypothetical", "unsourced"]);
export type RuleStatusName = z.infer<typeof RuleStatusSchema>;

/** One engine pack param as shown: value, status and source. */
export const ParamView = z.object({
  packId: z.string(),
  packVersion: z.string(),
  key: z.string(),
  /** Decimal string; null when unsourced (never a default). */
  value: z.string().nullable(),
  status: RuleStatusSchema,
  sourceNote: z.string().nullable(),
  sourceUrl: z.string().nullable(),
});
export type ParamView = z.infer<typeof ParamView>;

export const TaxParameters = z.object({
  asOf: IsoDate,
  params: z.array(ParamView),
  note: z.literal(TAX_NOT_ADVICE),
});
export type TaxParameters = z.infer<typeof TaxParameters>;
