import type { AuditAddition } from "../demo/audit-state";
import type { DemoData } from "../demo/data/types";
import type { FleetAction } from "../demo/fleet-state";
import type { DemoState } from "../demo/state";
import { world } from "./model";

type Make = (action: string, area: AuditAddition["area"],
  subject: AuditAddition["subject"], summary: string) => AuditAddition;

/**
 * The audit line for a step in Fleet: who did what to which car or
 * fine. Never an amount, a plate-holder's pay or a licence number. An
 * undo is its own line (the trail is append only). The subject carries
 * the item page type and the driver, so the item page's History shows it.
 */
export function fleetAudit(a: FleetAction, s: DemoState, d: DemoData,
  make: Make, who: string): AuditAddition | null {
  const nm = (id: string): string => d.people.person(id)?.name.en ?? id;
  const w = world(d, s);
  const car = (id: string): AuditAddition["subject"] => {
    const v = w.vehicles.find((x) => x.id === id);
    return { kind: "vehicle", id, type: "vehicle", label: v === undefined
      ? "Company car" : `${d.fleet.plateText(v.plate)}, ${
        d.fleet.vehicleName(v)}` };
  };
  const fine = (id: string): AuditAddition["subject"] => {
    const f = w.fines.find((x) => x.id === id);
    return { kind: "fine", id, type: "fine", label: f === undefined
      ? "Traffic fine" : `Fine ${f.fine.number}`, ...(f?.driverId == null
      ? {} : { personId: f.driverId }) };
  };
  if (a.type === "fleet-unlog") {
    const e = s.fleetLog.find((x) => x.seq === a.seq);
    if (e === undefined) return null;
    return make("time.fleet-step-undone", "time", "fineId" in e
      ? fine(e.fineId) : car(e.vehicleId),
    `${who} took back a fleet step.`);
  }
  const e = a.event;
  switch (e.kind) {
    case "assign": return make("time.fleet-assigned", "time",
      car(e.vehicleId), `${who} gave ${d.fleet.plateText(w.vehicles.find((
        v) => v.id === e.vehicleId)!.plate)} to ${nm(e.employeeId)}; the ` +
        "handover checklist is saved.");
    case "return": return make("time.fleet-returned", "time",
      car(e.vehicleId), `${who} took the car back; the return checklist ` +
      "is saved.");
    case "status": return make("time.fleet-status", "time",
      car(e.vehicleId), `${who} set the car to ${d.fleet.statusText[
        e.status].toLowerCase()}.`);
    case "odometer": return make("time.fleet-odometer", "time",
      car(e.vehicleId), `${who} recorded the odometer reading.`);
    case "service": return make("time.fleet-serviced", "time",
      car(e.vehicleId), `${who} recorded a service.`);
    case "cost": return make("time.fleet-cost", "time", car(e.vehicleId),
      `${who} added a ${e.cost} cost line.`);
    case "driver": return make("time.fleet-driver-picked", "time",
      fine(e.fineId), `${who} picked ${nm(e.employeeId)} as the driver ` +
      "of a fine with no driver on record.");
    case "ack": return make("time.fleet-fine-seen", "time", fine(e.fineId),
      `${who} confirmed they have seen the fine.`);
    case "pay": return make("time.fleet-pay-proposed", "time",
      fine(e.fineId), `${who} asked for the company to pay a fine; it ` +
      "waits for a sign-off. Nothing is paid by this step.");
    case "recover": return make("time.fleet-recovery-proposed", "time",
      fine(e.fineId), `${who} proposed recovering a fine from the ` +
      "employee. It is a proposal for HR, counsel to confirm; nothing is " +
      "deducted.");
    case "sign": return make(e.verdict === "sign"
      ? "time.fleet-signed-off" : "time.fleet-declined", "time",
    fine(e.fineId), `${who} ${e.verdict === "sign" ? "signed off"
      : "declined"} the ${e.of === "payable" ? "payment by the company"
      : "recovery proposal"} for a fine.` +
      (e.verdict === "decline" ? " A reason was given." : ""));
    case "recovered": return make("time.fleet-recovered", "time",
      fine(e.fineId), `${who} recorded the fine as recovered.`);
    case "dispute": return make("time.fleet-disputed", "time",
      fine(e.fineId), `${who} disputed a fine; a task went to HR.`);
    case "close": return make("time.fleet-closed", "time", fine(e.fineId),
      `${who} closed a fine.`);
  }
}
