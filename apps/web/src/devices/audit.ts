import { audit, type AuditDef } from "../kernel/define";
import type { DevAction } from "./state";

/**
 * One audit line per device action. The trail is read by the IT
 * manager, so a line holds the device code, counts and who acted; a
 * match names the person (as attendance lines do), a decline never
 * carries its reason.
 */
type Handled = DevAction["type"];
const TYPES: Record<Handled, true> = { "dev-add": true, "dev-edit": true,
  "dev-status": true, "dev-import": true, "dev-match": true,
  "dev-decline": true, "dev-reopen": true };

const device = (code: string) => ({ kind: "device", id: code,
  label: code });

export const devAudit = (): AuditDef => audit<DevAction>(TYPES, (a, c) => {
  const punch = (id: string) => c.s.devicePunches.find((p) => p.id === id);
  switch (a.type) {
    case "dev-add": return c.make("time.device-registered", "time",
      device(a.device.code), `${c.who} registered device ` +
      `${a.device.code} (${a.device.kind}, ${a.device.site}).`);
    case "dev-edit": return c.make("time.device-edited", "time",
      device(a.code), `${c.who} edited device ${a.code}.`);
    case "dev-status": return c.make(a.status === "disabled"
      ? "time.device-disabled" : "time.device-enabled", "time",
      device(a.code), `${c.who} ${a.status === "disabled" ? "disabled"
        : "enabled"} device ${a.code}.`);
    case "dev-import": return c.make("time.device-punches-imported",
      "time", { kind: "device-import", id: `imp-${c.s.deviceSeq + 1}`,
        label: a.source }, `${c.who} imported ${a.punches.length} device ` +
      `punches from ${a.source}; ${a.duplicates} already kept.`);
    case "dev-match": {
      const one = a.matches.length === 1 ? a.matches[0] : undefined;
      const p = one === undefined ? undefined : punch(one.id);
      return c.make("time.device-punches-matched", "time",
        p === undefined || one === undefined
          ? { kind: "device-punch", id: "batch", label: "Device punches" }
          : { kind: "device-punch", id: p.id, label: p.deviceCode,
            personId: one.employeeId },
        `${c.who} matched ${a.matches.length} device ` +
        `${a.matches.length === 1 ? "punch" : "punches"}.`);
    }
    case "dev-decline": {
      const p = punch(a.id);
      return c.make("time.device-punch-declined", "time",
        { kind: "device-punch", id: a.id, label: p?.deviceCode ?? a.id },
        `${c.who} declined a device punch. A reason was given.`);
    }
    case "dev-reopen": {
      const p = punch(a.id);
      return c.make("time.device-punch-reopened", "time",
        { kind: "device-punch", id: a.id, label: p?.deviceCode ?? a.id },
        `${c.who} took back a decision on a device punch.`);
    }
  }
});
