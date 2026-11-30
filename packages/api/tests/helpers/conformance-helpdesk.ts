import type { Res } from "./test-app";

type Hitter = (id: string, token: string | null, company: string | null,
  params?: Record<string, string>, body?: unknown,
  extra?: { query?: string }) => Promise<Res>;

const target = (firstMin: number, resolveMin: number) =>
  ({ firstMin, resolveMin });
const targets = { low: target(480, 2400), normal: target(240, 1440),
  high: target(120, 720), urgent: target(60, 240) };

/**
 * One successful call to each helpdesk route (the module is switched
 * on for the company by the caller). `owner` is a manager and `ownerId`
 * is the owner's user id (the one member of the flow's queue).
 */
export async function helpdeskFlow(hit: Hitter, owner: string,
  ownerId: string, c: string): Promise<void> {
  const own = (id: string, p: Record<string, string> = {}, b?: unknown,
    q?: string) => hit(id, owner, c, p, b, q === undefined ? {}
    : { query: q });
  await own("getHelpdeskSeat");
  await own("getHelpdeskSettings");
  await own("putHelpdeskSettings", {}, { workDays: [1, 2, 3, 4, 5],
    startMin: 480, endMin: 1020, warnPct: 75 });
  const pol = (await own("createHelpdeskPolicy", {}, { name:
    { en: "Flow", ar: "" }, targets })).body;
  await own("listHelpdeskPolicies");
  await own("updateHelpdeskPolicy", { id: pol.id }, { name:
    { en: "Flow two", ar: "" }, calendar: "business", targets });
  const q = { name: { en: "Flow desk", ar: "" }, kind: "staff",
    members: [ownerId], lead: ownerId, auto: "manual", policyId: pol.id,
    keywords: ["flow"] };
  const queue = (await own("createHelpdeskQueue", {}, q)).body;
  await own("listHelpdeskQueues");
  await own("updateHelpdeskQueue", { id: queue.id }, { ...q,
    auto: "round-robin" });
  const t = (await own("createHelpdeskTicket", {}, { subject: "Flow",
    body: "A request for the flow", kind: "staff" })).body.ticket;
  await own("listHelpdeskTickets");
  await own("getHelpdeskTicket", { id: t.id });
  await own("noteHelpdeskTicket", { id: t.id }, { text: "A note" });
  await own("assignHelpdeskTicket", { id: t.id }, { to: ownerId });
  await own("replyHelpdeskTicket", { id: t.id }, { text: "A reply",
    then: "open" });
  await own("escalateHelpdeskTicket", { id: t.id }, { to: ownerId,
    reason: "For the flow" });
  await own("getHelpdeskTicketSla", { id: t.id });
  await own("setHelpdeskTicketStatus", { id: t.id }, { status: "resolved"
  });
  await own("setHelpdeskTicketStatus", { id: t.id }, { status: "closed" });
  await own("answerHelpdeskSurvey", { id: t.id }, { score: 5 });
  await own("listHelpdeskAudit");
}
