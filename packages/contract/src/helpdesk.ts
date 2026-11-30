import { z } from "zod";
import { Id, Timestamp } from "./primitives";

/**
 * The helpdesk: the shapes (tickets, their thread, queues, service
 * level policies and the working calendar). One engine serves customer
 * tickets and the staff variant (internal IT and HR requests): a
 * ticket's `kind` and its queue are the only difference.
 *
 * The field meanings are those of the web module's model. People are
 * user ids. Moments are UTC timestamps; the service level maths counts
 * whole minutes on the Dubai calendar (`@payroll/engine/helpdesk`).
 * Nothing here moves money, posts a journal or sends a message: a
 * reply is kept on the ticket, it is not delivered by e-mail.
 */

export const HELPDESK_KINDS = ["customer", "staff"] as const;
export const HELPDESK_CHANNELS = ["email", "web", "manual", "staff"] as
  const;
export const HELPDESK_PRIORITIES = ["low", "normal", "high", "urgent"] as
  const;
export const HELPDESK_STATUSES = ["new", "open", "pending", "resolved",
  "closed"] as const;
export const HELPDESK_AUTO_ASSIGN = ["manual", "round-robin",
  "least-loaded"] as const;
export const HELPDESK_MESSAGE_KINDS = ["customer", "reply", "note",
  "system"] as const;
/** What a seat may do (see the API's access rules). */
export const HELPDESK_SEATS = ["manager", "agent", "it", "read",
  "requester"] as const;

export type HelpdeskKind = (typeof HELPDESK_KINDS)[number];
export type HelpdeskPriority = (typeof HELPDESK_PRIORITIES)[number];
export type HelpdeskStatus = (typeof HELPDESK_STATUSES)[number];
export type HelpdeskSeat = (typeof HELPDESK_SEATS)[number];

/**
 * The status changes a person may make: the same table as the web
 * reducer. A reply may also keep the status (open, pending, resolved).
 */
export const HELPDESK_TRANSITIONS: Readonly<Record<HelpdeskStatus,
  readonly HelpdeskStatus[]>> = {
  new: ["open", "pending", "resolved"],
  open: ["pending", "resolved"],
  pending: ["open", "resolved"],
  resolved: ["open", "closed"],
  closed: [],
};

export const HelpdeskKindEnum = z.enum(HELPDESK_KINDS);
export const HelpdeskChannelEnum = z.enum(HELPDESK_CHANNELS);
export const HelpdeskPriorityEnum = z.enum(HELPDESK_PRIORITIES);
export const HelpdeskStatusEnum = z.enum(HELPDESK_STATUSES);
export const HelpdeskAutoAssignEnum = z.enum(HELPDESK_AUTO_ASSIGN);
export const HelpdeskMessageKindEnum = z.enum(HELPDESK_MESSAGE_KINDS);
export const HelpdeskSeatEnum = z.enum(HELPDESK_SEATS);

export const HelpdeskWords = z.strictObject({
  en: z.string().min(1).max(60), ar: z.string().max(60),
});

/** A pause in the service level clock (waiting on the customer). */
export const HelpdeskPause = z.strictObject({
  from: Timestamp, to: Timestamp.nullable(),
});

export const HelpdeskSurvey = z.strictObject({
  askedAt: Timestamp,
  score: z.number().int().min(1).max(5).nullable(),
  comment: z.string().max(400),
  answeredAt: Timestamp.nullable(),
  by: Id.nullable(),
});

export const HelpdeskTicket = z.strictObject({
  id: Id,
  /** HD-0001: the reference the thread and the audit trail show. */
  ref: z.string().regex(/^HD-\d{4,}$/),
  subject: z.string().min(1).max(160),
  body: z.string().min(1).max(4000),
  channel: HelpdeskChannelEnum,
  kind: HelpdeskKindEnum,
  queueId: Id,
  priority: HelpdeskPriorityEnum,
  status: HelpdeskStatusEnum,
  category: z.string().max(60),
  requesterName: z.string().max(120),
  requesterEmail: z.string().max(120),
  /** A customer or company known elsewhere, through a port. */
  customerRef: z.string().max(60),
  /** The staff member who asked, for the staff variant. */
  employeeId: Id.nullable(),
  assignee: Id.nullable(),
  createdAt: Timestamp,
  firstResponseAt: Timestamp.nullable(),
  resolvedAt: Timestamp.nullable(),
  closedAt: Timestamp.nullable(),
  pauses: z.array(HelpdeskPause),
  /** 0 none, 1 warning, 2 breached, 3 long breached. */
  autoLevel: z.number().int().min(0).max(3),
  escalatedTo: Id.nullable(),
  escalationReason: z.string().max(300),
  survey: HelpdeskSurvey.nullable(),
  /** The ticket this one follows up. */
  relatedTo: Id.nullable(),
  /** Why the queue and priority were chosen. */
  routedBy: z.string().max(120),
});
export type HelpdeskTicket = z.infer<typeof HelpdeskTicket>;

export const HelpdeskMessage = z.strictObject({
  id: Id,
  ticketId: Id,
  kind: HelpdeskMessageKindEnum,
  by: Id.nullable(),
  at: Timestamp,
  text: z.string().max(4000),
  /** For `system`: the words key and its one argument. */
  key: z.string().max(40),
  arg: z.string().max(80),
});
export type HelpdeskMessage = z.infer<typeof HelpdeskMessage>;

export const HelpdeskQueue = z.strictObject({
  id: Id,
  name: HelpdeskWords,
  kind: HelpdeskKindEnum,
  /** People who work the queue (user ids). */
  members: z.array(Id).min(1).max(200),
  lead: Id,
  auto: HelpdeskAutoAssignEnum,
  policyId: Id,
  /** Words that route a new ticket here (lower case). */
  keywords: z.array(z.string().min(1).max(30)).max(30),
  /** The last member given a ticket (round robin). */
  last: Id.nullable(),
});
export type HelpdeskQueue = z.infer<typeof HelpdeskQueue>;

export const HelpdeskTarget = z.strictObject({
  firstMin: z.number().int().min(1).max(86_400),
  resolveMin: z.number().int().min(1).max(86_400),
});

export const HelpdeskPolicy = z.strictObject({
  id: Id,
  name: HelpdeskWords,
  calendar: z.enum(["business", "always"]),
  targets: z.strictObject({
    low: HelpdeskTarget, normal: HelpdeskTarget,
    high: HelpdeskTarget, urgent: HelpdeskTarget,
  }),
});
export type HelpdeskPolicy = z.infer<typeof HelpdeskPolicy>;

export const HelpdeskSettings = z.strictObject({
  /** Weekdays that are working days, 0 Sunday to 6 Saturday. */
  workDays: z.array(z.number().int().min(0).max(6)).min(1).max(7),
  /** Opening and closing minute of the day. */
  startMin: z.number().int().min(0).max(1439),
  endMin: z.number().int().min(1).max(1440),
  /** Percent of a target used before a warning shows. */
  warnPct: z.number().int().min(10).max(95),
});
export type HelpdeskSettings = z.infer<typeof HelpdeskSettings>;

/** A line of the audit trail: who, what, which ticket, when. Never
 * the text of a message. */
export const HelpdeskAuditLine = z.strictObject({
  id: Id,
  at: Timestamp,
  by: Id,
  action: z.string().min(1).max(40),
  ticketId: Id.nullable(),
});
export type HelpdeskAuditLine = z.infer<typeof HelpdeskAuditLine>;
