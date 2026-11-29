import type { OpsEvent } from "../../demo/intel-ops-state";
import { addDaysIso, daysBetweenIso, type Ctx } from "./source";

/**
 * PPE and uniform lifecycle (spec idea 7, a field module). It records
 * what was issued, with size and expiry, keeps a stock list, proposes
 * a reorder task before items expire, and lists what a leaver has not
 * returned (an overlay on the exit checklist). It records and reminds;
 * it says nothing about what the law requires (register L12).
 */
export type ItemState = "held" | "expiring" | "expired" | "returned";

export interface KitItem {
  id: string;
  employeeId: string;
  typeId: string;
  typeName: string;
  kind: "ppe" | "uniform";
  size: string;
  issuedOn: string;
  expiresOn: string;
  daysLeft: number;
  state: ItemState;
  /** The holder has left and the item is not back. */
  notReturned: boolean;
}

export interface StockRow {
  key: string;
  typeId: string;
  typeName: string;
  size: string;
  onHand: number;
  needed: number;
  shortBy: number;
}

export interface Reorder {
  key: string;
  typeId: string;
  typeName: string;
  size: string;
  count: number;
  /** The soonest expiry among the items it covers. */
  soonest: string;
  booked: boolean;
  taskId: string | null;
}

type Ev<K extends OpsEvent["kind"]> = Extract<OpsEvent, { kind: K }>;

function issues(c: Ctx): { id: string; employeeId: string; typeId: string;
  size: string; issuedOn: string; expiresOn: string }[] {
  const made = c.s.ops.log.filter((e): e is Ev<"ppe-issue"> =>
    e.kind === "ppe-issue").map((e) => ({ id: e.issueId,
    employeeId: e.employeeId, typeId: e.typeId, size: e.size,
    issuedOn: e.issuedOn, expiresOn: e.expiresOn }));
  return [...c.d.intelOps.issues, ...made];
}

export function kitItems(c: Ctx): KitItem[] {
  const back = new Set(c.s.ops.log.filter((e): e is Ev<"ppe-return"> =>
    e.kind === "ppe-return").map((e) => e.issueId));
  const lead = c.set.reorderDays;
  const left = new Set(c.d.people.people().filter((p) =>
    p.status === "left").map((p) => p.id));
  return issues(c).map((i) => {
    const t = c.d.intelOps.itemTypes.find((x) => x.id === i.typeId);
    const daysLeft = daysBetweenIso(c.asOf, i.expiresOn);
    const state: ItemState = back.has(i.id) ? "returned"
      : daysLeft < 0 ? "expired" : daysLeft <= lead ? "expiring" : "held";
    return { id: i.id, employeeId: i.employeeId, typeId: i.typeId,
      typeName: t?.name ?? i.typeId, kind: t?.kind ?? "ppe", size: i.size,
      issuedOn: i.issuedOn, expiresOn: i.expiresOn, daysLeft, state,
      notReturned: left.has(i.employeeId) && state !== "returned" };
  }).sort((a, b) => a.expiresOn.localeCompare(b.expiresOn) ||
    a.id.localeCompare(b.id));
}

/** Stock: the seed less what was issued here (no unit comes back). */
export function stockRows(c: Ctx): StockRow[] {
  const used = new Map<string, number>();
  for (const e of c.s.ops.log) {
    if (e.kind !== "ppe-issue") continue;
    const k = `${e.typeId}:${e.size}`;
    used.set(k, (used.get(k) ?? 0) + 1);
  }
  const rows = c.d.intelOps.stock.map((x) => {
    const key = `${x.typeId}:${x.size}`;
    const onHand = Math.max(0, x.onHand - (used.get(key) ?? 0));
    return { key, typeId: x.typeId, size: x.size, onHand,
      typeName: c.d.intelOps.itemTypes.find((t) => t.id === x.typeId)
        ?.name ?? x.typeId, needed: x.needed,
      shortBy: Math.max(0, x.needed - onHand) };
  });
  return rows;
}

/** Reorders proposed: items expiring or expired within the lead time. */
export function reorders(c: Ctx): Reorder[] {
  const due = kitItems(c).filter((i) => (i.state === "expiring" ||
    i.state === "expired") && !i.notReturned);
  const byKey = new Map<string, KitItem[]>();
  for (const i of due) {
    const k = `${i.typeId}:${i.size}`;
    byKey.set(k, [...(byKey.get(k) ?? []), i]);
  }
  const orders = c.s.ops.log.filter((e): e is Ev<"ppe-order"> =>
    e.kind === "ppe-order");
  return [...byKey].map(([key, xs]) => {
    const o = orders.find((e) => e.key === key);
    return { key, typeId: xs[0]!.typeId, typeName: xs[0]!.typeName,
      size: xs[0]!.size, count: xs.length,
      soonest: xs.map((x) => x.expiresOn).sort()[0]!, booked: o !== undefined,
      taskId: o?.taskId ?? null };
  }).sort((a, b) => a.soonest.localeCompare(b.soonest));
}

/** Who may see an item: its holder, their manager, HR and the GM. */
export function visibleKit(c: Ctx, all: readonly KitItem[]): KitItem[] {
  const v = c.viewer;
  if (v.role === "it") return [];
  if (v.role === "hr" || v.role === "gm") return [...all];
  return all.filter((i) => i.employeeId === v.me ||
    (v.role === "manager" && v.reports.has(i.employeeId)));
}

/** What a leaver still holds: the exit checklist's kit line. */
export const unreturnedFor = (c: Ctx, employeeId: string): KitItem[] =>
  kitItems(c).filter((i) => i.employeeId === employeeId &&
    i.state !== "returned");

/** Expiry-feed rows from the module: shown only while it is on. */
export interface KitExpiry { id: string; employeeId: string; label: string;
  expiresOn: string; daysLeft: number }

export const kitExpiryRows = (c: Ctx): KitExpiry[] =>
  kitItems(c).filter((i) => i.state !== "returned").map((i) => ({
    id: `kit-${i.id}`, employeeId: i.employeeId,
    label: `${i.typeName} (${i.size})`, expiresOn: i.expiresOn,
    daysLeft: i.daysLeft }));

/** The date a new item of a type runs out, from its life in months. */
export function expiryFor(c: Ctx, typeId: string, issuedOn: string): string {
  const t = c.d.intelOps.itemTypes.find((x) => x.id === typeId);
  const d = new Date(`${issuedOn}T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + (t?.lifeMonths ?? 12));
  return d.toISOString().slice(0, 10);
}

export const reorderDue = (c: Ctx): string =>
  addDaysIso(c.asOf, c.set.reorderDays);
