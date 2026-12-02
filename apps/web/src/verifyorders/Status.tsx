import type { ReactNode } from "react";
import { StatusChip } from "../ui/kit";
import type { KitTone } from "../ui/kit/tone";
import type { StatusTone } from "../ui/templates";

/** The order's status tones, mapped onto the kit's chip tones. */
const KIT: Record<StatusTone, KitTone> = {
  ok: "positive", done: "positive", warn: "attention", stop: "critical",
  neutral: "neutral",
};

/** A status as the kit's chip: icon and word, never colour alone. */
export function Status(p: { tone: StatusTone; children: ReactNode }) {
  return <StatusChip tone={KIT[p.tone]} quiet>{p.children}</StatusChip>;
}
