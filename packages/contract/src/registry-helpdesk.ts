import type { z } from "zod";
import * as helpdesk from "./helpdesk";
import * as api from "./helpdesk-api";

/** The helpdesk's named schemas (OpenAPI components, EXAMPLES keys). */
const FROM_API = ["HelpdeskTicketList", "HelpdeskTicketView",
  "HelpdeskSlaView", "HelpdeskQueueList", "HelpdeskPolicyList",
  "HelpdeskAuditList", "HelpdeskSeatView"];
const FROM_RECORDS = ["HelpdeskTicket", "HelpdeskMessage",
  "HelpdeskQueue", "HelpdeskPolicy", "HelpdeskSettings"];

const pick = (mod: Record<string, unknown>, names: readonly string[]) =>
  names.map((n) => {
    const s = mod[n];
    if (s === undefined) throw new Error(`no schema ${n}`);
    return [n, s as z.ZodType] as const;
  });

export const HELPDESK_SCHEMAS: Readonly<Record<string, z.ZodType>> =
  Object.fromEntries([...pick(api, FROM_API),
    ...pick(helpdesk, FROM_RECORDS)]);
