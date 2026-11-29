import type { DemoData } from "../demo/data/types";
import { daysBetween } from "../item/util";
import type { World } from "./model";
import { kmText } from "./words";

/**
 * Automatic reminders, derived (the demo clock is fixed, so nothing
 * "fires": a reminder is due when its condition holds on the demo date).
 * Each has a stable id and opens a record page (`fleet-reminder`). A
 * reminder whose condition no longer holds reads Done on its page.
 *
 * Rules (spec, 5.7): a registration or an insurance end date within 30
 * days or passed; a service within 30 days or 1,000 km; a fine whose
 * early-payment window ends within 14 days and is not settled; a holder's
 * driving licence ending within 60 days or ended.
 */
export type ReminderKind = "registration" | "insurance" | "service" |
  "discount" | "licence";

export interface Reminder {
  id: string;
  kind: ReminderKind;
  title: string;
  detail: string;
  dueOn: string;
  daysLeft: number;
  due: boolean;
  vehicleId: string | null;
  fineId: string | null;
  employeeId: string | null;
  /** The paper in the one expiry feed, for a registration or insurance. */
  expiryId: string | null;
}

export const KIND_WORD: Record<ReminderKind, string> = {
  registration: "Registration (Mulkiya)", insurance: "Insurance",
  service: "Service", discount: "Early-payment window",
  licence: "Driving licence" };

const when = (n: number): string => n === 0 ? "ends today"
  : n > 0 ? `ends in ${n} day${n === 1 ? "" : "s"}`
    : `ended ${-n} day${n === -1 ? "" : "s"} ago`;

/** Every reminder the rules can make, due or not, soonest first. */
export function allReminders(d: DemoData, w: World): Reminder[] {
  const asOf = d.people.asOf;
  const out: Reminder[] = [];
  const left = (iso: string): number => daysBetween(asOf, iso);
  for (const v of w.vehicles) {
    if (v.status === "disposed") continue;
    const car = `${d.fleet.plateText(v.plate)}, ${d.fleet.vehicleName(v)}`;
    const n = v.id.slice(4);
    const paper = (id: string, kind: "registration" | "insurance",
      on: string): void => {
      const days = left(on);
      out.push({ id: `${kind === "registration" ? "reg" : "ins"}-${v.id}`,
        kind, title: `${KIND_WORD[kind]}: ${car}`, detail: `The ${
          kind === "registration" ? "registration" : "insurance"} ${
          when(days)}.`, dueOn: on, daysLeft: days, due: days <= 30,
        vehicleId: v.id, fineId: null, employeeId: null, expiryId: id });
    };
    paper(`veh-reg-${n}`, "registration", v.registrationEndsOn);
    paper(`veh-ins-${n}`, "insurance", v.insuranceEndsOn);
    const sv = d.fleet.serviceDue(v);
    const days = left(sv.dueOn);
    out.push({ id: `svc-${v.id}`, kind: "service",
      title: `Service: ${car}`, detail: `Next service ${days < 0
        ? `was due ${-days} day${days === -1 ? "" : "s"} ago`
        : `due in ${days} day${days === 1 ? "" : "s"}`} or at ${
        kmText(sv.dueKm)} (${sv.kmLeft < 0
        ? `${kmText(-sv.kmLeft)} over` : `${kmText(sv.kmLeft)} left`}).`,
    dueOn: sv.dueOn, daysLeft: days, due: days <= 30 || sv.kmLeft <= 1000,
    vehicleId: v.id, fineId: null, employeeId: v.holder?.employeeId ??
      null, expiryId: null });
  }
  for (const f of w.fines) {
    if (f.fine.discountEndsOn === null) continue;
    const days = left(f.fine.discountEndsOn);
    const open = f.status === "new" || f.status === "driver-notified";
    out.push({ id: `disc-${f.id}`, kind: "discount",
      title: `Early-payment window: fine ${f.fine.number}`,
      detail: `The window printed on the notice ${when(days)}. The fine ` +
        "is not settled yet.", dueOn: f.fine.discountEndsOn,
      daysLeft: days, due: open && days >= 0 && days <= 14,
      vehicleId: f.vehicle.id, fineId: f.id, employeeId: f.driverId,
      expiryId: null });
  }
  for (const v of w.vehicles) {
    const h = v.holder;
    const lic = h === null ? null : d.fleet.licenceOf(h.employeeId);
    if (h === null || lic === null) continue;
    const days = left(lic.expiresOn);
    out.push({ id: `lic-${h.employeeId}`, kind: "licence",
      title: `Driving licence: ${d.people.person(h.employeeId)?.name.en ??
        h.employeeId}`, detail: `The licence on file ${when(days)}. They ` +
        `hold ${d.fleet.plateText(v.plate)}.`, dueOn: lic.expiresOn,
      daysLeft: days, due: days <= 60, vehicleId: v.id, fineId: null,
      employeeId: h.employeeId, expiryId: null });
  }
  return out.sort((a, b) => a.daysLeft - b.daysLeft ||
    a.id.localeCompare(b.id));
}

export const dueReminders = (d: DemoData, w: World): Reminder[] =>
  allReminders(d, w).filter((r) => r.due);
