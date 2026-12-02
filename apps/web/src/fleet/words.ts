import type { KitTone } from "../ui/kit";
import type { FineStatus } from "./model";

/**
 * Words and small formatters for Fleet. Kilometres are written with a
 * narrow no-break space, never a comma, so Hide amounts (which masks a
 * figure like 98,500) never mistakes a distance for an amount.
 */
export const kmText = (n: number): string => `${String(Math.trunc(n))
  .replace(/\B(?=(\d{3})+$)/g, " ")} km`;

const MONTHS = ["January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"];

/** "12 October 2026" from an ISO date or a moment. */
export const dayWord = (iso: string): string => `${Number(iso.slice(8,
  10))} ${MONTHS[Number(iso.slice(5, 7)) - 1] ?? ""} ${iso.slice(0, 4)}`;

/** "12 October 2026, 14:20" from a moment. */
export const momentWord = (at: string): string => at.length > 10
  ? `${dayWord(at)}, ${at.slice(11, 16)}` : dayWord(at);

export const TONE: Record<FineStatus, "ok" | "warn" | "stop" | "neutral" |
  "done"> = { new: "stop", "driver-notified": "warn",
  "paid-by-company": "ok", "to-recover": "warn", recovered: "ok",
  disputed: "warn", closed: "done" };

/** The one line that says what the legal reading of recovery is. */
export const COUNSEL_FLAG = "Counsel to confirm whether recovery from " +
  "pay is allowed, on what basis and with what written consent. This is " +
  "a proposal: nothing is deducted and no pay data changes.";

/** Status tones as kit tones: an icon and a word, the word unchanged. */
export const KIT: Record<"ok" | "warn" | "stop" | "neutral" | "done",
  KitTone> = { ok: "positive", warn: "attention", stop: "critical",
  neutral: "neutral", done: "neutral" };
