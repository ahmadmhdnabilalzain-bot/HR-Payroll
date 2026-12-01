import { consentActive, dayCutoff, retentionOk, samplingAllowed }
  from "@payroll/time-client/location-trail";
import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import { eventsOf, purgePreview, type LtAction, type LtState }
  from "./state";

/**
 * One audit line per change to continuous location punching. A line
 * names who acted and what changed; it never holds a coordinate, a
 * place or a time of a point (tracking data stays out of the trail).
 * An action that changes nothing (sampling with no consent, a second
 * agreement) leaves no line, as it leaves the store unchanged.
 */
export function locTrailAudit(a: LtAction, c: AuditCtx)
  : AuditAddition | null {
  const w: LtState = c.s.locTrail;
  const setting = { kind: "setting", id: "location-trail",
    label: "Continuous location punching" };
  switch (a.type) {
    case "lt-company":
      if (w.companyOn === a.on) return null;
      return c.make(`time.location-trail-${a.on ? "on" : "off"}`, "time",
        setting, `${c.who} switched continuous location punching ` +
        `${a.on ? "on" : "off"} for the company.`);
    case "lt-retention":
      if (!retentionOk(a.days) || a.days === w.retentionDays) return null;
      return c.make("time.location-trail-retention", "time", setting,
        `${c.who} set location points to be deleted after ${a.days} days.`);
    case "lt-purge": {
      const p = purgePreview(w, a.date);
      if (p.removed === 0) return null;
      return c.make("time.location-trail-deleted", "time", setting,
        `${c.who} deleted ${p.removed} location points from before ` +
        `${dayCutoff(a.date, w.retentionDays)}.`);
    }
    case "lt-consent": {
      const active = consentActive(eventsOf(w, a.employeeId));
      if ((a.decision === "agree") === active) return null;
      const name = c.d.employee(a.employeeId).name.en;
      return c.make(`time.location-trail-consent-${a.decision}`, "time",
        { kind: "employee", id: a.employeeId, label: name,
          personId: a.employeeId },
        a.decision === "agree"
          ? `${name} agreed to continuous location punching.`
          : `${name} withdrew agreement to continuous location ` +
            "punching; sampling stopped and their points were archived.");
    }
    case "lt-sample": {
      if (!samplingAllowed(w.companyOn, eventsOf(w, a.employeeId))) {
        return null;
      }
      const name = c.d.employee(a.employeeId).name.en;
      return c.make("time.location-trail-sampled", "time",
        { kind: "employee", id: a.employeeId, label: name,
          personId: a.employeeId },
        `${c.who} ran the Demo location source for ${name}.`);
    }
  }
}
