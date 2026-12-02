import type { KitTone } from "../ui/kit";
import type { StatusTone } from "../ui/templates";

/** A case status tone (see TONE in CasePage) as the kit's status tone. */
export const KIT_TONE: Record<StatusTone, KitTone> = { ok: "positive",
  warn: "attention", stop: "critical", neutral: "neutral", done: "positive" };
