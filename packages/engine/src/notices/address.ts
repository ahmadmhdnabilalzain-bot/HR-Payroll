import { isChat } from "./channels";
import type { NcChannelId, NcCode } from "./types";

/**
 * Addresses. A chat tool knows a person by a demo chat id (CH-0001); a
 * messaging app or SMS reaches a demo phone number only (+971 50 000
 * 0000 to 0009 9999). Nothing here reaches anyone.
 */
const CHAT_ID = /^CH-\d{4}$/;
const E164 = /^\+\d{8,15}$/;
const DEMO_PHONE = /^\+97150000\d{4}$/;

/** The address with spaces and dashes taken out (and upper case for chat). */
export function normalAddress(id: NcChannelId, raw: string): string {
  return isChat(id) ? raw.trim().toUpperCase()
    : raw.replace(/[\s-]/g, "");
}

/** Null when the address is a demo address for the connector, else why. */
export function addressWhy(id: NcChannelId, raw: string): NcCode | null {
  const a = normalAddress(id, raw);
  if (isChat(id)) return CHAT_ID.test(a) ? null : "NC_ADDRESS_FORMAT";
  if (!E164.test(a)) return "NC_ADDRESS_FORMAT";
  return DEMO_PHONE.test(a) ? null : "NC_ADDRESS_NOT_DEMO";
}

/** The last four characters that a person types back to confirm. */
export const addressTail = (addr: string): string => addr.slice(-4);

/** Who a message is for, with the last four digits only, never more. */
export const recipientLabel = (id: NcChannelId, addr: string): string =>
  isChat(id) ? `CH ...${addressTail(addr)}` : `...${addressTail(addr)}`;
