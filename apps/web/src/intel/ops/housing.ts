import type { OpsEvent } from "../../demo/intel-ops-state";
import { daysBetweenIso, type Ctx } from "./source";

/**
 * Housing and bed-space (spec idea 9, a field module). Units, rooms,
 * beds and who sleeps where; incoming hires get the open bed nearest
 * their site; lease and utility dates feed the expiry list when the
 * module is on. The municipal occupancy limit is a number the company
 * enters with its source: with none entered there is no warning, and
 * no number is built in (register L14).
 */
export interface BedRow {
  id: string;
  unitId: string;
  room: string;
  occupant: { key: string; name: string } | null;
}

export interface UnitRow {
  id: string;
  name: string;
  siteId: string;
  siteName: string;
  beds: BedRow[];
  open: number;
  leaseEndsOn: string;
  utilityDueOn: string;
  utilityKind: string;
  leaseDaysLeft: number;
  /** Rooms over the company's own limit (empty when none is entered). */
  overLimit: { room: string; people: number }[];
}

type Ev<K extends OpsEvent["kind"]> = Extract<OpsEvent, { kind: K }>;

const km = (a: { lat: number; lng: number }, b: { lat: number; lng: number })
  : number => {
  const r = Math.PI / 180;
  const x = Math.sin((b.lat - a.lat) * r / 2) ** 2 + Math.cos(a.lat * r) *
    Math.cos(b.lat * r) * Math.sin((b.lng - a.lng) * r / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(x));
};

/** Straight-line distance between two sites, in km (the places' fixed
 * points; nobody is located). */
export function siteKm(c: Ctx, from: string, to: string): number | null {
  const a = c.d.clock.places.find((p) => p.id === from);
  const b = c.d.clock.places.find((p) => p.id === to);
  return a === undefined || b === undefined ? null : km(a, b);
}

/** Who sleeps in which bed now: the seed, then the steps taken here. */
export function occupancy(c: Ctx): Map<string, { key: string; name: string }> {
  const out = new Map<string, { key: string; name: string }>();
  for (const [bed, id] of Object.entries(c.d.intelOps.occupancy)) {
    out.set(bed, { key: id, name: c.name(id) });
  }
  for (const e of c.s.ops.log) {
    if (e.kind === "hs-assign") out.set(e.bedId, { key: e.personKey,
      name: e.name });
    // Moving out books the checklist and frees the person's bed.
    if (e.kind === "hs-step" && e.step === "move-out") {
      for (const [bed, o] of out) if (o.key === e.personKey) out.delete(bed);
    }
  }
  return out;
}

export function unitRows(c: Ctx): UnitRow[] {
  const occ = occupancy(c);
  const limit = c.set.municipal;
  return c.d.intelOps.units.map((u) => {
    const beds: BedRow[] = u.beds.map((b) => ({ id: b.id, unitId: u.id,
      room: b.room, occupant: occ.get(b.id) ?? null }));
    const rooms = [...new Set(beds.map((b) => b.room))];
    const over = limit === null ? [] : rooms.map((room) => ({ room,
      people: beds.filter((b) => b.room === room && b.occupant !== null)
        .length })).filter((r) => r.people > limit.perRoom);
    return { id: u.id, name: u.name, siteId: u.siteId,
      siteName: c.d.intelOps.sites.find((x) => x.id === u.siteId)?.name ??
        u.siteId, beds, open: beds.filter((b) => b.occupant === null).length,
      leaseEndsOn: u.leaseEndsOn, utilityDueOn: u.utilityDueOn,
      utilityKind: u.utilityKind,
      leaseDaysLeft: daysBetweenIso(c.asOf, u.leaseEndsOn),
      overLimit: over };
  });
}

export interface Incoming { id: string; name: string; siteId: string;
  startsOn: string }

/** Hires still waiting for a bed. */
export function waiting(c: Ctx): Incoming[] {
  const placed = new Set(c.s.ops.log.flatMap((e) =>
    e.kind === "hs-assign" ? [e.personKey] : []));
  return c.d.intelOps.incoming.filter((i) => !placed.has(i.id));
}

export interface Suggestion { bedId: string; unitId: string; unitName: string;
  room: string; km: number; sameSite: boolean }

/** The open bed nearest the hire's site, then the lowest bed id. */
export function suggestBed(c: Ctx, hire: Incoming): Suggestion | null {
  const open = unitRows(c).flatMap((u) => u.beds.filter((b) =>
    b.occupant === null).map((b) => ({ u, b })));
  const ranked = open.map(({ u, b }) => ({ u, b, d: u.siteId === hire.siteId
    ? 0 : siteKm(c, u.siteId, hire.siteId) ?? 1e9 })).sort((x, y) =>
    x.d - y.d || x.b.id.localeCompare(y.b.id));
  const best = ranked[0];
  return best === undefined ? null : { bedId: best.b.id, unitId: best.u.id,
    unitName: best.u.name, room: best.b.room, km: Math.round(best.d * 10) / 10,
    sameSite: best.u.siteId === hire.siteId };
}

/** Lease and utility dates for the expiry list; only while on. */
export interface HousingExpiry { id: string; label: string; dueOn: string;
  daysLeft: number }

export function housingExpiryRows(c: Ctx): HousingExpiry[] {
  return c.d.intelOps.units.flatMap((u) => [
    { id: `${u.id}-lease`, label: `Lease: ${u.name}`, dueOn: u.leaseEndsOn,
      daysLeft: daysBetweenIso(c.asOf, u.leaseEndsOn) },
    { id: `${u.id}-utility`, label: `${u.utilityKind}: ${u.name}`,
      dueOn: u.utilityDueOn,
      daysLeft: daysBetweenIso(c.asOf, u.utilityDueOn) }])
    .sort((a, b) => a.dueOn.localeCompare(b.dueOn));
}

/** The checklist step booked for a person, if any. */
export function stepBooked(c: Ctx, key: string, step: "move-in" | "move-out")
  : string | null {
  const e = c.s.ops.log.filter((x): x is Ev<"hs-step"> =>
    x.kind === "hs-step" && x.personKey === key && x.step === step).at(-1);
  return e?.taskId ?? null;
}

/** People moved out whose move-out checklist has not been booked. */
export const MOVE_STEPS: Record<"move-in" | "move-out", string> = {
  "move-in": "Move-in checklist: keys, room inventory, house rules, " +
    "utility set-up",
  "move-out": "Move-out checklist: room inspection, keys back, utility " +
    "close-out" };
