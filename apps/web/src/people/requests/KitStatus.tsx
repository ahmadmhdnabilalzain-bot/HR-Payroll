import { StatusChip } from "../../ui/kit";
import type { KitTone } from "../../ui/kit";
import type { Tone } from "../papers/words";

/** The papers tone names, as the kit's status tones. */
const KIT: Record<Tone, KitTone> = { warn: "attention", info: "info",
  ok: "positive", quiet: "neutral", danger: "critical" };

/** A request status as a kit chip: the icon and the word, never colour
 * alone. The word is the status, so it is passed through as it is. */
export function KitStatus(p: { word: string; tone: Tone }) {
  return <StatusChip tone={KIT[p.tone]}>{p.word}</StatusChip>;
}
