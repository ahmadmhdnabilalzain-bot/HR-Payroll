import { z } from "zod";
import { Id, IsoDate, Money } from "../primitives";

export const MatchDifference = z.enum(["NET_DIFFERS", "VAT_DIFFERS",
  "DATE_DIFFERS", "TRN_DIFFERS"]);

/** A purchase a received invoice may be; a person decides (Ruling 28). */
export const MatchSuggestion = z.object({
  vatDocumentId: Id,
  documentNumber: z.string(),
  counterpartyName: z.string(),
  net: Money,
  vat: Money,
  taxDate: IsoDate,
  rank: z.enum(["exact", "likely"]),
  differences: z.array(MatchDifference),
});
export type MatchSuggestion = z.infer<typeof MatchSuggestion>;

export const MatchSuggestions = z.object({
  einvoiceId: Id,
  suggestions: z.array(MatchSuggestion),
});

export const MatchRequest = z.object({ vatDocumentId: Id });

export const CreatePurchaseRequest = z.object({
  categoryId: Id,
  taxDate: IsoDate.optional(),
  /** Needed when a purchase may already hold this invoice (audited). */
  confirmNotDuplicate: z.literal(true).optional(),
});
