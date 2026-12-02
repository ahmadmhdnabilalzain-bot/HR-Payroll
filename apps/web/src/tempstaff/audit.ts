import { audit, type AuditDef } from "../kernel/define";
import type { TempAction } from "./state";

/**
 * One audit line per temp-staffing action. The trail is read by the IT
 * manager, so a line holds only a reference (AGY-0001, TMP-0003,
 * TS-0002) and what was done: never a name, a licence number, a rate,
 * an hour count, a total, a reason or a note. The actor is HR, the
 * General manager or the manager who acted.
 */
type Handled = TempAction["type"];
const TYPES: Record<Handled, true> = { "tmp-agency-add": true,
  "tmp-agency-check": true, "tmp-agency-status": true,
  "tmp-worker-add": true, "tmp-worker-rate": true,
  "tmp-worker-active": true, "tmp-place": true, "tmp-unplace": true,
  "tmp-copy-week": true, "tmp-sheet-enter": true,
  "tmp-sheet-sign": true, "tmp-sheet-decline": true,
  "tmp-sheet-reopen": true, "tmp-invoice-total": true,
  "tmp-invoice-handoff": true, "tmp-invoice-take-back": true };

const pad4 = (n: number): string => String(n).padStart(4, "0");

export const tempAudit = (): AuditDef => audit<TempAction>(TYPES,
  (a, c) => {
    const s = c.s;
    const agency = (id: string) => {
      const x = s.tmpAgencies.find((y) => y.id === id);
      return { kind: "temp-agency", id, label: x?.ref ?? id };
    };
    const worker = (id: string) => {
      const x = s.tmpWorkers.find((y) => y.id === id);
      return { kind: "temp-worker", id, label: x?.ref ?? id };
    };
    const sheet = (id: string) => {
      const x = s.tmpSheets.find((y) => y.id === id);
      return { kind: "temp-sheet", id, type: "tempsheet",
        label: x?.ref ?? id };
    };
    const who = c.who;
    switch (a.type) {
      case "tmp-agency-add": {
        const n = s.tmpAgencies.length + 1;
        return c.make("time.temp-agency-added", "time", agency(`ag-${n}`),
          `${who} registered agency AGY-${pad4(n)}.`);
      }
      case "tmp-agency-check": return c.make("time.temp-agency-checked",
        "time", agency(a.id), `${who} recorded a licence check for ` +
        `${agency(a.id).label}.`);
      case "tmp-agency-status": return c.make("time.temp-agency-status",
        "time", agency(a.id), `${who} set ${agency(a.id).label} to ` +
        `${a.status}.`);
      case "tmp-worker-add": {
        const n = s.tmpWorkers.length + 1;
        return c.make("time.temp-worker-added", "time",
          worker(`wk-${n}`), `${who} added temp worker TMP-${pad4(n)}.`);
      }
      case "tmp-worker-rate": return c.make("time.temp-worker-rate",
        "time", worker(a.id), `${who} changed the agreed rate of ` +
        `${worker(a.id).label}.`);
      case "tmp-worker-active": return c.make("time.temp-worker-active",
        "time", worker(a.id), `${who} marked ${worker(a.id).label} ` +
        `${a.active ? "active" : "not active"}.`);
      case "tmp-place": return c.make("time.temp-scheduled", "time",
        worker(a.workerId), `${who} scheduled ${worker(a.workerId).label}` +
        " for a day.");
      case "tmp-unplace": return c.make("time.temp-unscheduled", "time",
        worker(a.workerId), `${who} lifted ${worker(a.workerId).label} ` +
        "from a day.");
      case "tmp-copy-week": return c.make("time.temp-week-copied", "time",
        { kind: "temp-week", id: a.to, label: a.to },
        `${who} copied a week of the temp schedule.`);
      case "tmp-sheet-enter": {
        const old = s.tmpSheets.find((y) => y.workerId === a.workerId &&
          y.weekStart === a.weekStart);
        const sub = old === undefined
          ? sheet(`ts-${s.tmpSheets.length + 1}`) : sheet(old.id);
        const ref = old?.ref ?? `TS-${pad4(s.tmpSheets.length + 1)}`;
        return c.make("time.temp-hours-entered", "time", { ...sub,
          label: ref }, `${who} entered hours on ${ref}.`);
      }
      case "tmp-sheet-sign": return c.make("time.temp-sheet-signed",
        "time", sheet(a.id), `${who} signed off ${sheet(a.id).label}.`);
      case "tmp-sheet-decline": return c.make("time.temp-sheet-declined",
        "time", sheet(a.id), `${who} declined ${sheet(a.id).label}. A ` +
        "reason was given.");
      case "tmp-sheet-reopen": return c.make("time.temp-sheet-reopened",
        "time", sheet(a.id), `${who} took back the sign-off of ` +
        `${sheet(a.id).label}.`);
      case "tmp-invoice-total": return c.make("time.temp-invoice-total",
        "time", agency(a.agencyId), `${who} recorded an agency invoice ` +
        `total for ${agency(a.agencyId).label}.`);
      case "tmp-invoice-handoff": return c.make("time.temp-invoice-ready",
        "time", { kind: "temp-invoice", id: a.id, label: "Invoice check" },
        `${who} marked an invoice check ready for payables.`);
      case "tmp-invoice-take-back": return c.make(
        "time.temp-invoice-taken-back", "time", { kind: "temp-invoice",
          id: a.id, label: "Invoice check" },
        `${who} took an invoice check back from payables.`);
    }
  });
