import type { KitTone } from "../ui/kit";
import type { Stage } from "./status/model";

/**
 * The tone of a status word. The word itself says the status (the
 * StatusChip keeps it); the tone and the chip's icon only help.
 */
const LINE: Record<string, KitTone> = {
  matched: "positive", rejected: "critical", missing: "attention",
  unexpected: "info", waiting: "neutral",
};

/** A line's status: matched, rejected, missing, unexpected, waiting. */
export function lineTone(state: string): KitTone {
  return LINE[state] ?? "neutral";
}

const STAGE: Record<Stage, KitTone> = {
  drafted: "neutral", sent: "info", received: "info",
  matched: "positive", returned: "attention",
};

/** A batch's stage on the payment status page. */
export function stageTone(stage: Stage): KitTone {
  return STAGE[stage];
}
