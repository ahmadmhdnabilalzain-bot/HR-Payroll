const id = (n: number) => `7c0e0f84-0000-4000-8000-000000000d${
  n.toString(16).padStart(2, "0")}`;
const USER = id(1);
const AGENT = id(2);
const AT = "2026-11-30T05:00:00.000Z";

const ticket = { id: id(3), ref: "HD-0001", subject: "VPN is slow",
  body: "The VPN drops every few minutes.", channel: "web",
  kind: "staff", queueId: id(4), priority: "normal", status: "open",
  category: "network", requesterName: "Sara", requesterEmail: "",
  customerRef: "", employeeId: USER, assignee: AGENT, createdAt: AT,
  firstResponseAt: null, resolvedAt: null, closedAt: null, pauses: [],
  autoLevel: 0, escalatedTo: null, escalationReason: "", survey: null,
  relatedTo: null, routedBy: "word:vpn|default" };
const message = { id: id(5), ticketId: id(3), kind: "customer",
  by: USER, at: AT, text: "The VPN drops every few minutes.", key: "",
  arg: "" };
const target = (firstMin: number, resolveMin: number) =>
  ({ firstMin, resolveMin });
const policy = { id: id(6), name: { en: "Standard", ar: "" },
  calendar: "business", targets: { low: target(480, 2400),
    normal: target(240, 1440), high: target(120, 720),
    urgent: target(60, 240) } };
const queue = { id: id(4), name: { en: "IT requests", ar: "" },
  kind: "staff", members: [AGENT], lead: AGENT, auto: "round-robin",
  policyId: id(6), keywords: ["vpn", "laptop"], last: AGENT };
const clock = { kind: "first", target: 240, used: 30, dueAt:
  "2026-11-30T09:00:00.000Z", state: "ok", pct: 12 };

export const HELPDESK_EXAMPLES: Readonly<Record<string, unknown>> = {
  HelpdeskTicket: ticket,
  HelpdeskTicketList: { items: [ticket] },
  HelpdeskMessage: message,
  HelpdeskTicketView: { ticket, messages: [message] },
  HelpdeskSlaView: { ticketId: id(3), policyId: id(6), at: AT,
    first: clock, resolve: { ...clock, kind: "resolve", target: 1440,
      pct: 2, dueAt: "2026-12-01T05:00:00.000Z" },
    badge: "ok", level: 0 },
  HelpdeskQueue: queue,
  HelpdeskQueueList: { items: [queue] },
  HelpdeskPolicy: policy,
  HelpdeskPolicyList: { items: [policy] },
  HelpdeskSettings: { workDays: [1, 2, 3, 4, 5], startMin: 480,
    endMin: 1020, warnPct: 75 },
  HelpdeskAuditList: { items: [{ id: id(7), at: AT, by: USER,
    action: "ticket-created", ticketId: id(3) }] },
  HelpdeskSeatView: { seat: "agent" },
};
