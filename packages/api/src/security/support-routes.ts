import type { SupportScope } from "@payroll/contract";
import type { SupportRouteMap } from "./support-guard";

/**
 * Route id -> the one scope that opens it. This is the server's half of
 * the support rule: a route not listed here stays shut (ROUTE_NOT_OPEN).
 * Only read routes belong here. No pay route may be listed, and
 * `isPayRoute` refuses pay ids before this map is read, so a pay id
 * added here would still be refused. The web guard is reviewed against
 * this file.
 */
const REPORTS: SupportScope = "reports-read";
const HELPDESK: SupportScope = "helpdesk-read";
const SETUP: SupportScope = "setup-read";

/**
 * No ledger report is listed. Each one shows pay-account totals or pay
 * postings to a reader who holds view-pay-cost, and pay is never open to
 * a support seat. reports-read therefore opens nothing on the server
 * until a pay-redacted report view exists (follow-up: "pay-redacted
 * report view for support").
 */
const MAP: Record<string, SupportScope> = {
  listHelpdeskTickets: HELPDESK,
  getHelpdeskTicket: HELPDESK,
  getHelpdeskTicketSla: HELPDESK,
  listHelpdeskAudit: HELPDESK,
  getTenantConfig: SETUP,
};

/**
 * Pay ids are never mapped. The guard's word check splits on dots and
 * dashes only, so a camelCase pay id ("getPayRun") would pass it: this
 * check refuses such a key when the module loads.
 */
const PAY_LIKE = /pay|salar|wps|sif|settlement/i;
for (const routeId of Object.keys(MAP)) {
  if (PAY_LIKE.test(routeId)) {
    throw new Error(`support route map names a pay route: ${routeId}`);
  }
}

export const SUPPORT_ROUTE_MAP: SupportRouteMap = MAP;
