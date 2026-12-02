import type { Article, Canned, Channel, DeskSettings, Kind, Priority,
  Queue, SlaPolicy, Status, VisitState } from "./model";

/** What a person fills in to open a ticket. */
export interface TicketDraft {
  subject: string;
  body: string;
  channel: Channel;
  kind: Kind;
  /** Null: the rules choose (rules.ts routeQueue). */
  queueId: string | null;
  /** Null: the rules choose (rules.ts routePriority). */
  priority: Priority | null;
  requesterName: string;
  requesterEmail: string;
  customerRef: string;
  employeeId: string | null;
  category: string;
}

/** Every step is stamped with who did it and the demo minute (`at`). */
export type DeskAction =
  | { type: "hd-ticket-create"; draft: TicketDraft; by: string; at: number }
  | { type: "hd-email-in"; from: string; fromName: string; subject: string;
    body: string; by: string; at: number }
  | { type: "hd-ticket-assign"; id: string; to: string | null; by: string;
    at: number }
  | { type: "hd-ticket-queue"; id: string; queueId: string; by: string;
    at: number }
  | { type: "hd-ticket-priority"; id: string; priority: Priority;
    by: string; at: number }
  | { type: "hd-ticket-reply"; id: string; text: string;
    cannedId: string | null; then: "open" | "pending" | "resolved";
    by: string; at: number }
  | { type: "hd-ticket-note"; id: string; text: string; by: string;
    at: number }
  | { type: "hd-ticket-status"; id: string; status: Status; by: string;
    at: number }
  | { type: "hd-ticket-escalate"; id: string; to: string; reason: string;
    by: string; at: number }
  | { type: "hd-customer-message"; id: string; text: string; by: string;
    at: number }
  | { type: "hd-survey-answer"; id: string; score: number;
    comment: string; by: string; at: number }
  | { type: "hd-handoff-task"; id: string; title: string;
    assignee: string; due: string; by: string; at: number }
  | { type: "hd-visit-request"; id: string; site: string; from: string;
    to: string; note: string; by: string; at: number }
  /** A decline needs its reason (decline-reason.ts); other states none. */
  | { type: "hd-visit-set"; id: string; state: VisitState;
    assignee: string | null; by: string; at: number; reason?: string }
  | { type: "hd-canned-save"; canned: Canned; by: string; at: number }
  | { type: "hd-canned-remove"; id: string; by: string; at: number }
  | { type: "hd-article-save"; article: Article; by: string; at: number }
  | { type: "hd-article-publish"; id: string; published: boolean;
    by: string; at: number }
  | { type: "hd-article-vote"; id: string; helpful: boolean; by: string;
    at: number }
  | { type: "hd-queue-save"; queue: Queue; by: string; at: number }
  | { type: "hd-policy-save"; policy: SlaPolicy; by: string; at: number }
  | { type: "hd-settings-set"; settings: DeskSettings; by: string;
    at: number }
  | { type: "hd-clock-advance"; minutes: number; by: string; at: number }
  | { type: "hd-clock-reset"; by: string; at: number };

export const DESK_TYPES = ["hd-ticket-create", "hd-email-in",
  "hd-ticket-assign", "hd-ticket-queue", "hd-ticket-priority",
  "hd-ticket-reply", "hd-ticket-note", "hd-ticket-status",
  "hd-ticket-escalate", "hd-customer-message", "hd-survey-answer",
  "hd-handoff-task", "hd-visit-request", "hd-visit-set", "hd-canned-save",
  "hd-canned-remove", "hd-article-save", "hd-article-publish",
  "hd-article-vote", "hd-queue-save", "hd-policy-save", "hd-settings-set",
  "hd-clock-advance", "hd-clock-reset"] as const satisfies
  readonly DeskAction["type"][];
