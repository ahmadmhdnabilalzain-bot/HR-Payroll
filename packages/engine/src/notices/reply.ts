import type { NcCode, NcReplyStep } from "./types";

/**
 * A reply to a sign-off request, read from the message text. Only "1"
 * (sign off) and "2" (decline) mean anything; Arabic-Indic digits count
 * the same. Anything else is refused with a code, and the chain does not
 * move. Who may reply, and whether the chain lets them, is decided by the
 * sign-off chain rules, not here.
 */
export type NcReplyParse =
  | { ok: true; step: NcReplyStep }
  | { ok: false; code: NcCode };

export function parseReply(text: string): NcReplyParse {
  const t = text.trim().replace(/[٠-٩]/g,
    (d) => String(d.charCodeAt(0) & 0x0f));
  if (t === "1") return { ok: true, step: "sign" };
  if (t === "2") return { ok: true, step: "decline" };
  return { ok: false, code: "NC_REPLY_UNKNOWN" };
}

/** The menu a sign-off message shows, in each language. */
export const NC_REPLY_MENU = {
  en: "1 = sign off, 2 = decline",
  ar: "1 للتوقيع، 2 للرفض",
} as const;
