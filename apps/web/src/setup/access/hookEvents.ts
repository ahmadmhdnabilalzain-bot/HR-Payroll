import type { MessageKey } from "../../i18n/t";
import { epochOf, thinBody } from "./hookSign";

/**
 * The webhook event types the server sends, in plain words. The list
 * is the server's own (WEBHOOK_EVENT_TYPES plus ping, copied here
 * because the web app reads the contract through the API client only).
 * Events carry ids only; nothing in them is an amount.
 */
export type EventEntity = "employee" | "leave-request" | "pay-run"
  | "expense-claim" | "endpoint";

export interface EventInfo {
  type: string;
  name: MessageKey;
  entity: EventEntity;
  entityKey: MessageKey;
  /** True when the event also carries the outcome of a decision. */
  decision: boolean;
}

export const EVENT_INFO: readonly EventInfo[] = [
  { type: "employee.created", name: "webhookDemo.evEmployeeCreated",
    entity: "employee", entityKey: "webhookDemo.evEntityEmployee",
    decision: false },
  { type: "employee.updated", name: "webhookDemo.evEmployeeUpdated",
    entity: "employee", entityKey: "webhookDemo.evEntityEmployee",
    decision: false },
  { type: "leave.requested", name: "webhookDemo.evLeaveRequested",
    entity: "leave-request", entityKey: "webhookDemo.evEntityLeave",
    decision: false },
  { type: "leave.decided", name: "webhookDemo.evLeaveDecided",
    entity: "leave-request", entityKey: "webhookDemo.evEntityLeave",
    decision: true },
  { type: "pay-run.approved", name: "webhookDemo.evPayRun",
    entity: "pay-run", entityKey: "webhookDemo.evEntityPayRun",
    decision: false },
  { type: "expense-claim.decided", name: "webhookDemo.evExpenseDecided",
    entity: "expense-claim", entityKey: "webhookDemo.evEntityExpense",
    decision: true },
  { type: "ping", name: "webhookDemo.evPing",
    entity: "endpoint", entityKey: "webhookDemo.evEntityEndpoint",
    decision: false },
];

/** The demo's own event names (audit actions) mapped to server types. */
const DEMO_ACTION: Record<string, string> = {
  "payrun.signed-off": "pay-run.approved",
  "payrun.approved": "pay-run.approved",
  "employee.created": "employee.created",
};

/** The server type a demo audit action is delivered as. */
export function serverTypeOf(action: string): string {
  return DEMO_ACTION[action] ?? "ping";
}

export function eventInfo(type: string): EventInfo | undefined {
  return EVENT_INFO.find((e) => e.type === type);
}

const ENTITY_ID: Record<EventEntity, string> = {
  employee: "00000000-0000-4000-8000-000000000001",
  "leave-request": "00000000-0000-4000-8000-000000000002",
  "pay-run": "00000000-0000-4000-8000-000000000003",
  "expense-claim": "00000000-0000-4000-8000-000000000004",
  endpoint: "00000000-0000-4000-8000-000000000005",
};

const EVENT_ID = "evt_00000000-0000-4000-8000-00000000000a";

/** The whole body an event sends, as an example (ids only). */
export function examplePayload(info: EventInfo, at: string): string {
  return thinBody({ eventId: EVENT_ID, type: info.type, at,
    entityType: info.entity, entityId: ENTITY_ID[info.entity],
    outcome: info.decision ? "approved" : undefined });
}

/** One stored delivery as it went out: headers and body, in order. */
export interface Wire {
  id: string;
  ts: string;
  body: string;
  type: string;
  headers: { name: string; value: string }[];
}

export function wireOf(x: { eventId: string; eventAction: string;
  at: string }): Wire {
  const type = serverTypeOf(x.eventAction);
  const info = eventInfo(type);
  const entity = info?.entity ?? "endpoint";
  const entityId = ENTITY_ID[entity];
  const ts = String(epochOf(x.at));
  const body = thinBody({ eventId: x.eventId, type, at: x.at,
    entityType: entity, entityId,
    outcome: info?.decision === true ? "approved" : undefined });
  return { id: x.eventId, ts, body, type, headers: [
    { name: "x-webhook-id", value: x.eventId },
    { name: "x-webhook-timestamp", value: ts }] };
}
