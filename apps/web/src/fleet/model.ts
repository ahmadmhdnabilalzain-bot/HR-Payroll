import type { Fils } from "@payroll/engine";
import type {
  FleetAssignment,
  FleetCost,
  FleetFine,
  FleetVehicle,
  VehicleStatus,
} from "../demo/data/fleet-types";
import type { DemoData } from "../demo/data/types";
import { cleanReason, isDeclineReason } from "../demo/decline-reason";
import type { FleetEvent } from "../demo/fleet-state";
import type { DemoState } from "../demo/state";

/**
 * Fleet, pure. The world is replayed from the seeded data and the log
 * (demo/fleet-state.ts), and every rule lives here: a car goes only to
 * a person whose licence on file covers the day, a payable is signed by
 * the General manager and never by its maker or the driver, a recovery
 * is a proposal that changes no pay, and a closed fine stays closed.
 * An event that breaks a rule is skipped and listed in `ignored`.
 */

type S = Pick<DemoState, "fleetLog">;

export type FineStatus = "new" | "driver-notified" | "paid-by-company" |
  "to-recover" | "recovered" | "disputed" | "closed";

export const FINE_TEXT: Record<FineStatus, string> = { new: "New",
  "driver-notified": "Driver notified", "paid-by-company":
  "Paid by company", "to-recover": "To recover", recovered: "Recovered",
  disputed: "Disputed", closed: "Closed" };

export type SignState = "waiting" | "signed" | "declined";

export interface Payable {
  id: string;
  fineId: string;
  payee: string;
  amount: Fils;
  state: SignState;
  maker: string;
  madeOn: string;
  signer: string | null;
  signedOn: string | null;
  /** Why the company payment was declined; "" when not declined. */
  declineReason: string;
}

export interface Recovery {
  fineId: string;
  /** "recovered" is only a record that HR booked it elsewhere. */
  state: SignState | "recovered";
  maker: string;
  madeOn: string;
  signer: string | null;
  signedOn: string | null;
  /** Why the recovery was declined; "" when not declined. */
  declineReason: string;
}

export interface Dispute { note: string; by: string; on: string;
  taskId: string }

export interface VehicleView extends FleetVehicle {
  holder: FleetAssignment | null;
}

export interface FineView {
  fine: FleetFine;
  id: string;
  vehicle: VehicleView;
  /** The driver at the time of the fine, or null: no driver on record. */
  driverId: string | null;
  how: "assignment" | "picked" | "none";
  /** The assignment that held the car at that moment (not for a pick). */
  assignment: FleetAssignment | null;
  status: FineStatus;
  /** The day the driver was told (by the system), or null. */
  notifiedOn: string | null;
  acknowledgedOn: string | null;
  payable: Payable | null;
  recovery: Recovery | null;
  dispute: Dispute | null;
  closedOn: string | null;
  /** What waits for a sign-off now, if anything. */
  waiting: "payable" | "recovery" | null;
}

export interface Ignored { seq: number; why: string }

export interface World {
  vehicles: VehicleView[];
  assignments: FleetAssignment[];
  costs: FleetCost[];
  fines: FineView[];
  payables: Payable[];
  ignored: Ignored[];
}

const dayOf = (at: string): string => at.slice(0, 10);

interface Work {
  pick: { employeeId: string; on: string } | null;
  ack: string | null;
  payable: Payable | null;
  recovery: Recovery | null;
  dispute: Dispute | null;
  closedOn: string | null;
}

/** Replay the seed and the log into the world as it stands. */
export function world(d: DemoData, s: S): World {
  const f = d.fleet;
  const ignored: Ignored[] = [];
  const skip = (e: FleetEvent, why: string): void => {
    ignored.push({ seq: e.seq, why });
  };
  const list: FleetAssignment[] = f.assignments.map((a) => ({ ...a }));
  const veh = new Map<string, FleetVehicle>(f.vehicles.map((v) =>
    [v.id, { ...v }]));
  const costs: FleetCost[] = [...f.costs];
  const log = [...s.fleetLog].sort((a, b) => a.seq - b.seq);
  for (const e of log) {
    const v = "vehicleId" in e ? veh.get(e.vehicleId) : undefined;
    if ("vehicleId" in e && v === undefined) {
      skip(e, "no such car");
      continue;
    }
    switch (e.kind) {
      case "assign": {
        if (e.role !== "hr") {
          skip(e, "only the fleet officer assigns");
          continue;
        }
        const why = f.assignRefusal({ status: v!.status,
          holder: f.heldNow(list, e.vehicleId),
          personCar: f.carOf(list, e.employeeId),
          licence: f.licenceOf(e.employeeId), on: dayOf(e.at) });
        if (why !== null) { skip(e, f.refusalText[why]); continue; }
        const last = list.filter((a) => a.vehicleId === e.vehicleId)
          .map((a) => a.to ?? a.from).sort().at(-1) ?? "";
        if (e.at < last) {
          skip(e, "the car was held after this time");
          continue;
        }
        list.push({ id: `asg-new-${e.seq}`, vehicleId: e.vehicleId,
          employeeId: e.employeeId, from: e.at, to: null, use: e.use,
          handover: e.sheet, returned: null });
        break;
      }
      case "return": {
        const h = list.find((a) => a.vehicleId === e.vehicleId &&
          a.to === null);
        if (h === undefined || e.at <= h.from) {
          skip(e, "not held");
          continue;
        }
        if (e.role !== "hr" && e.by !== h.employeeId) {
          skip(e, "only the fleet officer or the holder");
          continue;
        }
        h.to = e.at;
        h.returned = e.sheet;
        break;
      }
      case "status": {
        const free = f.heldNow(list, e.vehicleId) === null;
        const ok = e.role === "hr" && free && v!.status !== "disposed" &&
          e.status !== v!.status;
        if (!ok) { skip(e, "not allowed"); continue; }
        v!.status = e.status;
        v!.statusSince = e.on;
        break;
      }
      case "odometer": {
        if (e.km < v!.odometerKm) {
          skip(e, "an odometer never goes back");
          continue;
        }
        v!.odometerKm = e.km;
        v!.odometerOn = e.on;
        break;
      }
      case "service": {
        if (e.role !== "hr" || e.km < v!.odometerKm) {
          skip(e, "not allowed"); continue;
        }
        v!.lastServiceOn = e.on;
        v!.lastServiceKm = e.km;
        v!.odometerKm = e.km;
        v!.odometerOn = e.on;
        costs.push({ id: `cost-new-${e.seq}`, vehicleId: e.vehicleId,
          on: e.on, kind: "service", amount: e.amount, note: e.note });
        break;
      }
      case "cost": {
        if (e.role !== "hr") { skip(e, "not allowed"); continue; }
        costs.push({ id: `cost-new-${e.seq}`, vehicleId: e.vehicleId,
          on: e.on, kind: e.cost, amount: e.amount, note: e.note });
        break;
      }
      default: break;
    }
  }
  const vehicles = [...veh.values()].map((v): VehicleView => ({ ...v,
    holder: f.heldNow(list, v.id) }));
  const vById = new Map(vehicles.map((v) => [v.id, v]));
  const fines = f.fines.map((x) => fineView(d, x, vById.get(x.vehicleId)!,
    list, log, skip));
  const payables = fines.flatMap((x) => x.payable === null ? []
    : [x.payable]);
  return { vehicles, assignments: list, costs, fines, payables, ignored };
}

function fineView(d: DemoData, x: FleetFine, vehicle: VehicleView,
  list: FleetAssignment[], log: FleetEvent[],
  skip: (e: FleetEvent, why: string) => void): FineView {
  const f = d.fleet;
  const hit = f.driverAt(list, x.vehicleId, x.at);
  const w: Work = { pick: null, ack: null, payable: null, recovery: null,
    dispute: null, closedOn: x.status === "closed" ? x.receivedOn : null };
  const driver = (): string | null => hit?.employeeId ??
    w.pick?.employeeId ?? null;
  const active = (): boolean => w.payable?.state === "waiting" ||
    w.payable?.state === "signed";
  const recovering = (): boolean => w.recovery !== null &&
    w.recovery.state !== "declined";
  for (const e of log) {
    if (!("fineId" in e) || e.fineId !== x.id) continue;
    if (w.closedOn !== null) { skip(e, "the fine is closed"); continue; }
    const me = e.by;
    switch (e.kind) {
      case "driver":
        if (e.role === "hr" && hit === null && w.pick === null &&
          d.people.person(e.employeeId) !== null) {
          w.pick = { employeeId: e.employeeId, on: e.on };
        } else skip(e, "a driver is on record already");
        break;
      case "ack":
        if (me === driver()) w.ack = e.on; else skip(e, "not the driver");
        break;
      case "pay":
        if (e.role === "hr" && !active() && !recovering() &&
          w.dispute === null) {
          w.payable = { id: `pay-${x.id}`, fineId: x.id,
            payee: x.authority, amount: x.amount, state: "waiting",
            maker: me, madeOn: e.on, signer: null, signedOn: null,
            declineReason: "" };
        } else skip(e, "cannot pay this fine now");
        break;
      case "recover":
        if (e.role === "hr" && driver() !== null && !active() &&
          !recovering() && w.dispute === null) {
          w.recovery = { fineId: x.id, state: "waiting", maker: me,
            madeOn: e.on, signer: null, signedOn: null,
            declineReason: "" };
        } else skip(e, "cannot propose recovery now");
        break;
      case "sign": {
        const t = e.of === "payable" ? w.payable : w.recovery;
        const ok = t !== null && t.state === "waiting" && e.role === "gm" &&
          me !== t.maker && me !== driver() && w.dispute === null;
        if (!ok) { skip(e, "not allowed to sign this"); continue; }
        // The one rule for every decline: no valid reason, no decline.
        if (e.verdict === "decline" && !isDeclineReason(e.reason)) {
          skip(e, "a decline needs a reason");
          continue;
        }
        t.state = e.verdict === "sign" ? "signed" : "declined";
        t.signer = me;
        t.signedOn = e.on;
        t.declineReason = e.verdict === "decline" && isDeclineReason(e.reason)
          ? cleanReason(e.reason) : "";
        break;
      }
      case "recovered":
        if (e.role === "hr" && w.recovery?.state === "signed") {
          w.recovery.state = "recovered";
        } else skip(e, "no signed recovery");
        break;
      case "dispute":
        if ((me === driver() || e.role === "hr") && w.dispute === null &&
          w.payable?.state !== "signed" &&
          w.recovery?.state !== "signed" &&
          w.recovery?.state !== "recovered") {
          w.dispute = { note: e.note, by: me, on: e.on, taskId: e.taskId };
        } else skip(e, "cannot dispute now");
        break;
      case "close":
        if (e.role === "hr" && (w.payable?.state === "signed" ||
          w.recovery?.state === "recovered" || w.dispute !== null)) {
          w.closedOn = e.on;
        } else skip(e, "nothing settled to close");
        break;
      default: break;
    }
  }
  const who = driver();
  const status: FineStatus = w.closedOn !== null ? "closed"
    : w.dispute !== null ? "disputed"
      : w.recovery?.state === "recovered" ? "recovered"
        : w.payable?.state === "signed" ? "paid-by-company"
          : w.recovery !== null && w.recovery.state !== "declined"
            ? "to-recover" : who !== null ? "driver-notified" : "new";
  const waiting = w.dispute !== null ? null
    : w.payable?.state === "waiting" ? "payable"
      : w.recovery?.state === "waiting" ? "recovery" : null;
  return { fine: x, id: x.id, vehicle, driverId: who,
    how: hit !== null ? "assignment" : w.pick !== null ? "picked" : "none",
    assignment: hit, status, notifiedOn: who === null ? null
      : w.pick?.on ?? x.receivedOn, acknowledgedOn: w.ack,
    payable: w.payable, recovery: w.recovery as Recovery | null,
    dispute: w.dispute, closedOn: w.closedOn, waiting };
}

export const vehicleById = (w: World, id: string): VehicleView | null =>
  w.vehicles.find((v) => v.id === id) ?? null;

export const fineById = (w: World, id: string): FineView | null =>
  w.fines.find((x) => x.id === id) ?? null;

/** The assignments of a car, newest first. */
export const historyOfCar = (w: World, vehicleId: string)
  : FleetAssignment[] => w.assignments.filter((a) =>
  a.vehicleId === vehicleId).sort((a, b) => b.from.localeCompare(a.from));

export type { VehicleStatus };
