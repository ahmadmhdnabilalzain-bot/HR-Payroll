import type { AppDeps } from "../deps";
import { register, type App, type ReqCtx } from "../http/context";
import { guarded } from "../ledger/api-errors";
import {
  getSettings,
  listAudit,
  listPolicies,
  listQueues,
  putSettings,
  savePolicy,
  saveQueue,
} from "../helpdesk/admin";
import { openCx } from "../helpdesk/cx";
import {
  answerSurvey,
  assignTicket,
  createTicket,
  escalateTicket,
  listTickets,
  noteTicket,
  replyTicket,
  setStatus,
  slaView,
  view,
} from "../helpdesk/tickets";

type Id = { id: string };
type Ctx<B = any, Q = any, P = any> = ReqCtx<B, Q, P>;

/** Helpdesk routes: every handler is gated by module and seat, and
 * every write leaves an audit row in the same transaction. */
export function registerHelpdeskRoutes(app: App, deps: AppDeps): void {
  const on = (id: string, fn: (ctx: Ctx, c: Awaited<ReturnType<
    typeof openCx>>) => Promise<unknown>) =>
    register(app, deps, id, (ctx: Ctx) => guarded(async () =>
      fn(ctx, await openCx(ctx))));
  const items = <T>(list: Promise<T[]>) => list.then((x) => ({ items: x }));

  on("getHelpdeskSeat", async (_x, c) => ({ seat: c.who.seat }));
  on("listHelpdeskTickets", (x, c) => items(listTickets(c, x.query)));
  on("createHelpdeskTicket", (x, c) => createTicket(c, x.body));
  on("getHelpdeskTicket", (x: Ctx<unknown, unknown, Id>, c) =>
    view(c, x.params.id));
  on("replyHelpdeskTicket", (x: Ctx<any, unknown, Id>, c) =>
    replyTicket(c, x.params.id, x.body));
  on("noteHelpdeskTicket", (x: Ctx<any, unknown, Id>, c) =>
    noteTicket(c, x.params.id, x.body.text));
  on("assignHelpdeskTicket", (x: Ctx<any, unknown, Id>, c) =>
    assignTicket(c, x.params.id, x.body.to));
  on("setHelpdeskTicketStatus", (x: Ctx<any, unknown, Id>, c) =>
    setStatus(c, x.params.id, x.body.status));
  on("escalateHelpdeskTicket", (x: Ctx<any, unknown, Id>, c) =>
    escalateTicket(c, x.params.id, x.body.to, x.body.reason));
  on("answerHelpdeskSurvey", (x: Ctx<any, unknown, Id>, c) =>
    answerSurvey(c, x.params.id, x.body.score, x.body.comment));
  on("getHelpdeskTicketSla", (x: Ctx<unknown, unknown, Id>, c) =>
    slaView(c, x.params.id));
  on("listHelpdeskAudit", (x, c) =>
    items(listAudit(c, x.query.ticketId)));

  on("listHelpdeskQueues", (_x, c) => items(listQueues(c)));
  on("createHelpdeskQueue", (x, c) => saveQueue(c, null, x.body));
  on("updateHelpdeskQueue", (x: Ctx<any, unknown, Id>, c) =>
    saveQueue(c, x.params.id, x.body));
  on("listHelpdeskPolicies", (_x, c) => items(listPolicies(c)));
  on("createHelpdeskPolicy", (x, c) => savePolicy(c, null, x.body));
  on("updateHelpdeskPolicy", (x: Ctx<any, unknown, Id>, c) =>
    savePolicy(c, x.params.id, x.body));
  on("getHelpdeskSettings", async (_x, c) => getSettings(c));
  on("putHelpdeskSettings", (x, c) => putSettings(c, x.body));
}
