import { reportDate } from "@payroll/demo-data";
import type { AccessData } from "./data";
import type { AddedHook } from "./state";

export type HookRow = AccessData["hooks"][number];

/** The most endpoints one company may have (server: 10 per company). */
export const HOOK_LIMIT = 10;

function rowOf(h: AddedHook): HookRow {
  return { id: h.id, name: h.name, url: h.url,
    secretMasked: h.secretMasked, events: h.events,
    createdOn: h.stamp.on, createdById: h.byId,
    status: "working", statusText: "No events yet", deliveries: [],
    createdText: reportDate(h.stamp.on) };
}

/** The access data with the endpoints added in this demo appended. */
export function withAdded(d: AccessData, added: AddedHook[]): AccessData {
  if (added.length === 0) return d;
  return { ...d, hooks: [...d.hooks, ...added.map(rowOf)] };
}
