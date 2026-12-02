/**
 * The helpdesk in the demo: plain data and pure functions, so the rules
 * are tested without a screen. One engine serves customer tickets and
 * the staff variant (internal IT and HR requests): a ticket's `kind` and
 * its queue are the only difference. Time is whole minutes on the demo's
 * own clock (clock.ts); nothing here reads the real clock. Nothing here
 * moves money or posts a journal.
 */
export type Lang2 = { en: string; ar: string };

export type Channel = "email" | "web" | "manual" | "staff";
export type Kind = "customer" | "staff";
export type Priority = "low" | "normal" | "high" | "urgent";
export type Status = "new" | "open" | "pending" | "resolved" | "closed";
export type Audience = "customers" | "staff" | "both";
export type AutoAssign = "manual" | "round-robin" | "least-loaded";

export const PRIORITIES: readonly Priority[] = ["low", "normal", "high",
  "urgent"];
export const STATUSES: readonly Status[] = ["new", "open", "pending",
  "resolved", "closed"];

/** A pause in the SLA clock (waiting on the customer). `to` is null while
 * the pause is still running. Minutes on the demo clock. */
export interface Pause { from: number; to: number | null }

export interface Survey {
  /** Minute the request was made (when the ticket closed). */
  askedAt: number;
  score: number | null;
  comment: string;
  answeredAt: number | null;
  /** Who recorded the answer. */
  by: string;
}

export interface Ticket {
  id: string;
  ref: string;
  subject: string;
  body: string;
  channel: Channel;
  kind: Kind;
  queueId: string;
  priority: Priority;
  status: Status;
  category: string;
  requesterName: string;
  requesterEmail: string;
  /** A customer or company known to CRM or sales, through the port. */
  customerRef: string;
  /** The staff member who asked, for the staff variant. */
  employeeId: string | null;
  assignee: string | null;
  createdAt: number;
  firstResponseAt: number | null;
  resolvedAt: number | null;
  closedAt: number | null;
  pauses: Pause[];
  /** 0 none, 1 warning, 2 breached, 3 long breached (sla.ts). */
  autoLevel: 0 | 1 | 2 | 3;
  /** A person it was escalated to by hand, and why. */
  escalatedTo: string | null;
  escalationReason: string;
  survey: Survey | null;
  taskId: string | null;
  visitId: string | null;
  /** The ticket this one follows up (a reply to a closed ticket). */
  relatedTo: string | null;
  /** Why the queue and priority were chosen (rules.ts). */
  routedBy: string;
}

export type MessageKind = "customer" | "reply" | "note" | "system";

export interface Message {
  id: string;
  ticketId: string;
  kind: MessageKind;
  by: string;
  at: number;
  text: string;
  /** For `system`: the words key and its one argument. */
  key: string;
  arg: string;
  cannedId: string | null;
}

export interface Queue {
  id: string;
  name: Lang2;
  kind: Kind;
  /** People who work the queue (person ids). */
  members: string[];
  lead: string;
  auto: AutoAssign;
  policyId: string;
  /** Words that route a new ticket here (lower case, en or ar). */
  keywords: string[];
  /** The last member given a ticket (round robin). */
  last: string;
}

export interface PolicyTarget { firstMin: number; resolveMin: number }

export interface SlaPolicy {
  id: string;
  name: Lang2;
  calendar: "business" | "always";
  targets: Record<Priority, PolicyTarget>;
}

export interface Canned { id: string; title: Lang2; text: Lang2;
  /** Null for every queue. */
  queueId: string | null }

export interface Article {
  id: string;
  title: Lang2;
  body: Lang2;
  tags: string[];
  audience: Audience;
  published: boolean;
  views: number;
  helpful: number;
  notHelpful: number;
  updatedOn: string;
}

export type VisitState = "requested" | "booked" | "done" | "declined";

export interface Visit {
  id: string;
  ticketId: string;
  site: string;
  /** ISO days. */
  from: string;
  to: string;
  note: string;
  state: VisitState;
  assignee: string | null;
  by: string;
  at: number;
  /** The reason the visit was declined with (a decline only). */
  declineReason?: string;
}

export interface DeskSettings {
  /** Weekdays that are working days, 0 Sunday to 6 Saturday. */
  workDays: number[];
  startMin: number;
  endMin: number;
  /** Percent of the target used before a warning shows. */
  warnPct: number;
}

export interface DeskCounters { ticket: number; msg: number; visit: number;
  canned: number; article: number; queue: number; policy: number }

export interface DeskState {
  settings: DeskSettings;
  tickets: Ticket[];
  messages: Message[];
  queues: Queue[];
  policies: SlaPolicy[];
  canned: Canned[];
  articles: Article[];
  visits: Visit[];
  /** Minutes the demo clock was moved on from 09:00 on the demo day. */
  clockOffset: number;
  next: DeskCounters;
}

export interface DeskSlice { helpdesk: DeskState }

export const DESK_SETTINGS: DeskSettings = { workDays: [1, 2, 3, 4, 5],
  startMin: 8 * 60, endMin: 17 * 60, warnPct: 75 };

export const DESK_INITIAL: DeskState = {
  settings: DESK_SETTINGS, tickets: [], messages: [], queues: [],
  policies: [], canned: [], articles: [], visits: [], clockOffset: 0,
  next: { ticket: 21, msg: 1, visit: 1, canned: 1, article: 1, queue: 1,
    policy: 1 },
};

/** The state with the seeded rows in front (seed.ts, world.ts). */
export interface World {
  tickets: Ticket[];
  messages: Message[];
  queues: Queue[];
  policies: SlaPolicy[];
  canned: Canned[];
  articles: Article[];
  visits: Visit[];
}
