import type { AppDeps } from "../deps";
import { register, type App, type ReqCtx } from "../http/context";
import { guarded } from "../ledger/api-errors";
import { listSeats, putSeat, putSettings, settingsView } from "../crm/admin";
import { openCx } from "../crm/cx";
import { fallbackSalesPort, type SalesPort } from "../crm/ports";
import {
  convertLead,
  createOpp,
  listOpps,
  moveOpp,
  renewalOf,
  updateOpp,
} from "../crm/pipeline";
import {
  convertQuote,
  createQuote,
  getQuote,
  listQuotes,
  nudgeQuote,
  reviseQuote,
  sendQuote,
  signOffQuote,
  submitQuote,
  answerQuote,
} from "../crm/quotes";
import {
  createActivity,
  createAttachment,
  createCompany,
  createContact,
  createLead,
  listActivities,
  listAttachments,
  listCompanies,
  listContacts,
  listEvents,
  listLeads,
  updateActivity,
  updateCompany,
  updateContact,
  updateLead,
} from "../crm/records";
import { forecastView, renewalsDue, winRateView } from "../crm/reports";
import { loadLead, loadOpp } from "../crm/rows";

type Id = { id: string };
type Ctx<B = any, Q = any, P = any> = ReqCtx<B, Q, P>;

export interface CrmPorts {
  /** The sales module's port; default: the in-module fallback. */
  sales?: SalesPort;
}

/** CRM routes (task 16): every handler is gated by module and seat. */
export function registerCrmRoutes(app: App, deps: AppDeps,
  ports: CrmPorts = {}): void {
  const sales = ports.sales ?? fallbackSalesPort;
  const on = (id: string, fn: (ctx: Ctx, c: Awaited<ReturnType<
    typeof openCx>>) => Promise<unknown>) =>
    register(app, deps, id, (ctx: Ctx) => guarded(async () =>
      fn(ctx, await openCx(ctx))));
  const items = <T>(list: Promise<T[]>) => list.then((x) => ({ items: x }));

  on("listCrmLeads", (x, c) => items(listLeads(c, x.query)));
  on("createCrmLead", (x, c) => createLead(c, x.body));
  on("getCrmLead", (x: Ctx<unknown, unknown, Id>, c) =>
    loadLead(c.tx, c.companyId, x.params.id));
  on("updateCrmLead", (x: Ctx<any, unknown, Id>, c) =>
    updateLead(c, x.params.id, x.body));
  on("convertCrmLead", (x: Ctx<any, unknown, Id>, c) =>
    convertLead(c, x.params.id, x.body));

  on("listCrmCompanies", (_x, c) => items(listCompanies(c)));
  on("createCrmCompany", (x, c) => createCompany(c, x.body));
  on("updateCrmCompany", (x: Ctx<any, unknown, Id>, c) =>
    updateCompany(c, x.params.id, x.body));
  on("listCrmContacts", (_x, c) => items(listContacts(c)));
  on("createCrmContact", (x, c) => createContact(c, x.body));
  on("updateCrmContact", (x: Ctx<any, unknown, Id>, c) =>
    updateContact(c, x.params.id, x.body));

  const oppView = async (c: Awaited<ReturnType<typeof openCx>>,
    id: string) => ({ opportunity: await loadOpp(c.tx, c.companyId, id),
    renewal: await renewalOf(c, id) });
  on("listCrmOpportunities", (x, c) => items(listOpps(c, x.query)));
  on("createCrmOpportunity", async (x, c) =>
    oppView(c, (await createOpp(c, x.body)).id));
  on("getCrmOpportunity", (x: Ctx<unknown, unknown, Id>, c) =>
    oppView(c, x.params.id));
  on("updateCrmOpportunity", async (x: Ctx<any, unknown, Id>, c) =>
    oppView(c, (await updateOpp(c, x.params.id, x.body)).id));
  on("moveCrmOpportunity", async (x: Ctx<any, unknown, Id>, c) => {
    const r = await moveOpp(c, x.params.id, x.body.stage,
      x.body.lostReason);
    return { opportunity: r.opportunity, renewal: r.renewal };
  });

  on("listCrmActivities", (x, c) => items(listActivities(c, x.query)));
  on("createCrmActivity", (x, c) => createActivity(c, x.body));
  on("updateCrmActivity", (x: Ctx<any, unknown, Id>, c) =>
    updateActivity(c, x.params.id, x.body));

  on("listCrmQuotes", (_x, c) => items(listQuotes(c)));
  on("createCrmQuote", (x, c) => createQuote(c, x.body));
  on("getCrmQuote", (x: Ctx<unknown, unknown, Id>, c) =>
    getQuote(c, x.params.id));
  on("reviseCrmQuote", (x: Ctx<any, unknown, Id>, c) =>
    reviseQuote(c, x.params.id, x.body));
  on("submitCrmQuote", (x: Ctx<any, unknown, Id>, c) =>
    submitQuote(c, x.params.id));
  on("signOffCrmQuote", (x: Ctx<any, unknown, Id>, c) =>
    signOffQuote(c, x.params.id, null));
  on("declineCrmQuote", (x: Ctx<any, unknown, Id>, c) =>
    signOffQuote(c, x.params.id, x.body.reason));
  on("sendCrmQuote", (x: Ctx<any, unknown, Id>, c) =>
    sendQuote(c, x.params.id));
  on("answerCrmQuote", (x: Ctx<any, unknown, Id>, c) =>
    answerQuote(c, x.params.id, x.body.outcome));
  on("convertCrmQuote", (x: Ctx<any, unknown, Id>, c) =>
    convertQuote(c, sales, x.params.id, x.body.customerName));
  on("nudgeCrmQuote", (x: Ctx<any, unknown, Id>, c) =>
    nudgeQuote(c, x.params.id));

  on("getCrmForecast", (_x, c) => forecastView(c));
  on("listCrmRenewalsDue", async (x, c) =>
    ({ items: await renewalsDue(c, x.query.withinDays) }));
  on("getCrmWinRate", (x, c) => winRateView(c, x.query.from, x.query.to));

  on("getCrmSettings", (_x, c) => settingsView(c));
  on("putCrmSettings", (x, c) => putSettings(c, x.body.templateId,
    x.body.edits));
  on("listCrmSeats", async (_x, c) => ({ items: await listSeats(c) }));
  on("putCrmSeat", async (x: Ctx<any, unknown, { userId: string }>, c) =>
    ({ items: await putSeat(c, x.params.userId, x.body.role) }));

  on("listCrmAttachments", async (x, c) =>
    ({ items: await listAttachments(c, x.query) }));
  on("createCrmAttachment", (x, c) => createAttachment(c, x.body));
  on("listCrmEvents", async (x, c) =>
    ({ items: await listEvents(c, x.query) }));
}
