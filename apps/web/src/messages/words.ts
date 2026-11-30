import type { MessageKey } from "../i18n/t";
import type { Presence } from "../demo/data/messages-types";
import type { Receipt } from "./model";

/** The receipt under the viewer's latest message, as a message key. */
export const RECEIPT_KEY: Record<Receipt, MessageKey> = {
  Sent: "swRecon.msgReceiptSent", Delivered: "swRecon.msgReceiptDelivered",
  Seen: "swRecon.msgReceiptSeen",
};

/** Today's attendance word, as a message key. */
export const PRESENCE_KEY: Record<Exclude<Presence, null>, MessageKey> = {
  in: "swRecon.msgPresenceIn", out: "swRecon.msgPresenceOut",
  leave: "swRecon.msgPresenceLeave",
};
