import type { ClockKind } from "@payroll/time-client/clock";
import type { MessageKey } from "../i18n/t";

/**
 * The word on each clock action button (the card, the phone bar, the
 * capture sheet). A message key, so English and Arabic both come from
 * the word files (i18n/en|ar/swMisc.ts) and never a fixed English string.
 */
export const ACTION_WORD: Record<ClockKind, MessageKey> = {
  in: "swMisc.clockWordIn", out: "swMisc.clockWordOut",
  "break-start": "swMisc.clockWordBreakStart",
  "break-end": "swMisc.clockWordBreakEnd" };
