import { z } from "zod";
import {
  HelpdeskAuditLine,
  HelpdeskAutoAssignEnum,
  HelpdeskChannelEnum,
  HelpdeskKindEnum,
  HelpdeskMessage,
  HelpdeskPolicy,
  HelpdeskPriorityEnum,
  HelpdeskQueue,
  HelpdeskSeatEnum,
  HelpdeskSettings,
  HelpdeskStatusEnum,
  HelpdeskTarget,
  HelpdeskTicket,
  HelpdeskWords,
} from "./helpdesk";
import { Id, Timestamp } from "./primitives";

/**
 * Helpdesk API: request and response shapes of the `/v1/helpdesk`
 * routes. Request bodies are NOT strict: a field the server owns (a
 * reference, a status, a time, who made it) that a client sends is
 * dropped, never trusted.
 */
const Items = <T extends z.ZodType>(t: T) => z.object({ items: z.array(t) });

/* ------------------------------ tickets ---------------------------- */

export const HelpdeskTicketCreate = z.object({
  subject: z.string().min(1).max(160),
  body: z.string().min(1).max(4000),
  kind: HelpdeskKindEnum.default("staff"),
  channel: HelpdeskChannelEnum.default("web"),
  /** Default: the queue the words route to, else the first of the kind.
   * Only a work seat may choose. */
  queueId: Id.optional(),
  /** Default: from the words. Only a work seat may choose. */
  priority: HelpdeskPriorityEnum.optional(),
  category: z.string().max(60).default(""),
  requesterName: z.string().max(120).default(""),
  requesterEmail: z.string().max(120).regex(/^([^\s@]+@[^\s@]+)?$/)
    .default(""),
  customerRef: z.string().max(60).default(""),
  /** The member the request is for. A requester's own request is
   * always for themself; only a work seat may name someone else. */
  employeeId: Id.nullable().default(null),
});
export type HelpdeskTicketCreate = z.infer<typeof HelpdeskTicketCreate>;

export const HelpdeskTicketQuery = z.object({
  status: HelpdeskStatusEnum.optional(),
  kind: HelpdeskKindEnum.optional(),
  queueId: Id.optional(),
  assignee: Id.optional(),
});

export const HelpdeskReplyCreate = z.object({
  text: z.string().min(1).max(4000),
  /** The status the ticket has after the reply. */
  then: z.enum(["open", "pending", "resolved"]).default("open"),
});
export type HelpdeskReplyCreate = z.infer<typeof HelpdeskReplyCreate>;

/** An internal note: never returned to a requester seat. */
export const HelpdeskNoteCreate = z.object({
  text: z.string().min(1).max(4000),
});

export const HelpdeskAssign = z.object({ to: Id.nullable() });
export const HelpdeskStatusChange = z.object({
  status: HelpdeskStatusEnum,
});
export const HelpdeskEscalate = z.object({
  to: Id, reason: z.string().min(1).max(300),
});
export const HelpdeskSurveyAnswer = z.object({
  score: z.number().int().min(1).max(5),
  comment: z.string().max(400).default(""),
});

export const HelpdeskTicketView = z.object({
  ticket: HelpdeskTicket,
  /** Oldest first. A requester seat never gets an internal note. */
  messages: z.array(HelpdeskMessage),
});
export const HelpdeskTicketList = Items(HelpdeskTicket);
export const HelpdeskIdParams = z.object({ id: Id });

/* ----------------------- service level state ----------------------- */

export const HelpdeskClockState = z.enum(["ok", "warning", "breached",
  "paused", "met", "late"]);

export const HelpdeskClockView = z.object({
  kind: z.enum(["first", "resolve"]),
  /** The target and the working minutes used, in whole minutes. */
  target: z.number().int(), used: z.number().int(),
  /** Null while the clock is paused. */
  dueAt: Timestamp.nullable(),
  state: HelpdeskClockState,
  pct: z.number().int().min(0).max(999),
});

export const HelpdeskSlaView = z.object({
  ticketId: Id,
  policyId: Id,
  /** The moment the clocks were read. */
  at: Timestamp,
  first: HelpdeskClockView,
  resolve: HelpdeskClockView,
  badge: HelpdeskClockState,
  level: z.number().int().min(0).max(3),
});

/* ----------------------- queues, policies, hours ------------------- */

export const HelpdeskQueueSave = z.object({
  name: HelpdeskWords,
  kind: HelpdeskKindEnum,
  members: z.array(Id).min(1).max(200),
  lead: Id,
  auto: HelpdeskAutoAssignEnum.default("manual"),
  policyId: Id,
  keywords: z.array(z.string().min(1).max(30)).max(30).default([]),
});
export type HelpdeskQueueSave = z.infer<typeof HelpdeskQueueSave>;

export const HelpdeskPolicySave = z.object({
  name: HelpdeskWords,
  calendar: z.enum(["business", "always"]).default("business"),
  targets: z.object({
    low: HelpdeskTarget, normal: HelpdeskTarget,
    high: HelpdeskTarget, urgent: HelpdeskTarget,
  }),
});
export type HelpdeskPolicySave = z.infer<typeof HelpdeskPolicySave>;

export const HelpdeskSettingsPut = HelpdeskSettings;
export const HelpdeskQueueList = Items(HelpdeskQueue);
export const HelpdeskPolicyList = Items(HelpdeskPolicy);

/* ------------------------------ the rest --------------------------- */

export const HelpdeskAuditQuery = z.object({
  ticketId: Id.optional(),
});
export const HelpdeskAuditList = Items(HelpdeskAuditLine);

/** The caller's own seat, so a screen knows what to offer. */
export const HelpdeskSeatView = z.object({ seat: HelpdeskSeatEnum });
