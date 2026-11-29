import type { DemoData } from "../demo/data/types";
import { hrefOf, parseHash } from "../demo/route";
import type { DemoState } from "../demo/state";
import { mayOpen } from "../nav/registry";
import { ticketRows, type TicketRow } from "../people/requests/model";
import { meOf } from "./model";
import { seatOf } from "../nav/seats";

/**
 * Request threads in the chat list: they stay where they are (on the
 * request) and open from here. HR and the GM see the help desk; anyone
 * else sees the requests they raised.
 */
export function myTickets(d: DemoData, s: DemoState): TicketRow[] {
  const company = s.role === "hr" || s.role === "gm";
  const me = meOf(d, s);
  return ticketRows(d, s).filter((t) => company || t.employeeId === me);
}

/** Where a ticket's thread opens for the viewer, or null. */
export function ticketHref(s: DemoState, id: string): string | null {
  const company = s.role === "hr" || s.role === "gm";
  const href = company ? hrefOf("people", "requests", "helpdesk", id)
    : hrefOf("me", "hr-requests", id);
  return mayOpen(seatOf(s), parseHash(href)) ? href : null;
}
