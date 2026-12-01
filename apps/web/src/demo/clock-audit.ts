import type { AuditAddition } from "./audit-state";
import type { ClockAction } from "./clock-state";
import type { DemoData } from "./data/types";
import type { DemoState } from "./state";

type Make = (action: string, area: AuditAddition["area"],
  subject: AuditAddition["subject"], summary: string) => AuditAddition;

const WORD = { in: "logged arrival", out: "logged departure",
  "break-start": "started a break", "break-end": "ended a break" } as const;

/**
 * The audit line for each clock step: an event, an undo, the answer to
 * the notice, a change of the company's setting and every look at a
 * photo. Names a person and a site; never a coordinate, a picture, or
 * the text of a reason.
 */
export function clockAudit(a: ClockAction, s: DemoState, d: DemoData,
  make: Make, who: string): AuditAddition | null {
  const name = (id: string): string => d.employee(id).name.en;
  const emp = (id: string): AuditAddition["subject"] =>
    ({ kind: "employee", id, label: name(id), personId: id });
  switch (a.type) {
    case "clock-event": {
      const d0 = a.draft;
      const at = d0.placeName !== null ? ` at ${d0.placeName}`
        : d0.away ? ", away from a site" : "";
      return make(`time.clock-${d0.kind}`, "time", emp(d0.employeeId),
        `${name(d0.employeeId)} ${WORD[d0.kind]}${at}.`);
    }
    case "clock-undo": {
      const e = s.clockEvents.find((x) => x.id === a.id);
      return e === undefined ? null : make("time.clock-undone", "time",
        emp(e.employeeId), `${name(e.employeeId)} took back a clock ` +
        "event.");
    }
    case "clock-consent": return make("time.clock-notice", "time",
      emp(a.employeeId), a.agreed
        ? `${name(a.employeeId)} agreed to the attendance notice.`
        : `${name(a.employeeId)} chose to log attendance without the photo.`);
    case "clock-pause":
    case "clock-resume": return make(`time.clock-${a.type === "clock-pause"
      ? "paused" : "resumed"}`, "time", emp(a.employeeId),
    `${name(a.employeeId)} ${a.type === "clock-pause" ? "paused"
      : "resumed"} time tracking.`);
    case "clock-consent-withdraw": return make("time.clock-withdrawn",
      "time", emp(a.employeeId), `${name(a.employeeId)} withdrew ` +
      "agreement to the attendance photo.");
    case "clock-setting": return make("time.clock-setting", "time",
      { kind: "setting", id: "clock", label: "Attendance capture" },
      `${who} set attendance capture to ${a.setting.mode}.`);
    case "clock-photo-view": {
      const e = s.clockEvents.find((x) => x.id === a.eventId);
      return make("time.clock-photo-viewed", "time", e === undefined
        ? { kind: "clock", id: a.eventId, label: "Attendance photo" }
        : emp(e.employeeId), `${who} opened an attendance photo` +
        `${e === undefined ? "" : ` of ${name(e.employeeId)}`}.`);
    }
    case "geo-refuse": return make("time.geofence-refuse", "time",
      { kind: "setting", id: "geofence-refuse", label: "Refuse outside" },
      `${who} set refusal outside the site ${a.on ? "on" : "off"}.`);
    case "geo-switch": return make("time.geofence-switch", "time",
      { kind: "setting", id: "geofence", label: "Geofence rules" },
      `${who} turned geofence rules ${a.on ? "on" : "off"} for clock-in.`);
    case "geo-rule": {
      const site = d.clock.places.find((p) => p.id === a.rule.placeId)
        ?.name ?? a.rule.placeId;
      return make("time.geofence-rule", "time",
        { kind: "setting", id: a.rule.placeId, label: site },
        `${who} set the clock-in rule for ${site} to ${a.rule.rule}.`);
    }
    case "geo-demo-fix": return make("time.geofence-demo-fix", "time",
      { kind: "setting", id: "geofence-demo", label: "Demo location" },
      `${who} set the demo location to ${a.demoFix}.`);
    case "geo-override": {
      // The note's text is never written to the trail.
      if (a.note.trim() === "") return null;
      const e = s.clockEvents.find((x) => x.id === a.eventId);
      if (e === undefined) return null;
      return make("time.geofence-override", "time", emp(e.employeeId),
        `${who} recorded an HR override on ${name(e.employeeId)}'s ` +
        "clock-in.");
    }
    default: return null;
  }
}
