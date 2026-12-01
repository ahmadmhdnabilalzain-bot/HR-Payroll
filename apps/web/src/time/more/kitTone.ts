import type { KitTone } from "../../ui/kit";

/** The old status tones, as Visual v2 kit tones (the words stay). */
const KIT: Record<string, KitTone> = {
  ok: "positive", done: "positive", warn: "attention", danger: "critical",
  open: "info", info: "info", plain: "neutral", quiet: "neutral",
  neutral: "neutral",
};

/** A status tone from the screen's own word, as a kit tone. */
export function kitTone(tone: string): KitTone {
  return KIT[tone] ?? "neutral";
}
