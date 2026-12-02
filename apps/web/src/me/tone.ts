import type { KitTone } from "../ui/kit";
import type { Tone } from "../people/papers/words";

/**
 * The papers' status tone as the kit's tone. The status word always
 * comes with it (StatusChip), so the colour never carries the state.
 */
const KIT: Record<Tone, KitTone> = { ok: "positive", warn: "attention",
  info: "info", quiet: "neutral", danger: "critical" };

export const kitTone = (tone: Tone): KitTone => KIT[tone];
