import type { KitTone } from "../../ui/kit";

/** The states a draft can be in (the word says it; the tone adds a mark). */
export type DraftState = "draft" | "sent" | "signed" | "declined";

/** A sent draft waits for a decision; a signed one is done. */
export const STATE_TONE: Record<DraftState, KitTone> = {
  draft: "neutral",
  sent: "attention",
  signed: "positive",
  declined: "neutral",
};
