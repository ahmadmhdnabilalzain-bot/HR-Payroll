import {
  AS_OF,
  CHANGE_FIELDS,
  REQUESTABLE_ROLES,
  REQUESTS_OWNER,
  TICKET_BASIS,
  TICKET_CATEGORIES,
  accessRequests,
  calendarMarks,
  helpTickets,
  profileChanges,
  ticketEntitlements,
  travelRequests,
  type DemoCompany,
} from "@payroll/demo-data";
import {
  fillAccess,
  fillChanges,
  fillTickets,
  fillTravel,
} from "@payroll/demo-data/fill-requests";
import type { RequestsData } from "./requests-types";

/** The Requests view over the demo company. Imported only by adapter.ts. */
export function adaptRequests(c: DemoCompany): RequestsData {
  return {
    asOf: AS_OF, ownerId: REQUESTS_OWNER, changeFields: CHANGE_FIELDS,
    profileChanges: () => [...profileChanges(c),
      ...fillChanges(c)], ticketBasis: TICKET_BASIS,
    entitlements: () => ticketEntitlements(c),
    travelRequests: () => [...travelRequests(c), ...fillTravel(c)],
    ticketCategories: TICKET_CATEGORIES,
    tickets: () => [...helpTickets(c), ...fillTickets(c)],
    requestableRoles: REQUESTABLE_ROLES,
    accessRequests: () => [...accessRequests(c),
      ...fillAccess(c)],
    marks: (ym) => calendarMarks(c, ym),
  };
}
