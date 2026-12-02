import type { StatusTone } from "../../ui/templates";
import type { KitTone } from "../../ui/kit/tone";

/**
 * The kit tone for a feed's status word. The word always says the
 * status (StatusChip), the tone only adds its colour and shape.
 */
const KIT: Record<StatusTone, KitTone> = {
  ok: "positive",
  warn: "attention",
  stop: "critical",
  neutral: "neutral",
  done: "positive",
};

export const chipTone = (tone: StatusTone): KitTone => KIT[tone];
