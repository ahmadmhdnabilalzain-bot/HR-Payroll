import { audit, type AuditDef } from "../kernel/define";
import { PARTLEAVE_ACTIONS, type PartAction } from "./state";

/**
 * One audit line per action (LEA-020). Lines name the person and the
 * day and the kind of part day; never the reason, an hour figure typed
 * by the person or an amount.
 */
const TYPES = Object.fromEntries(PARTLEAVE_ACTIONS.map((t) =>
  [t, true])) as Record<PartAction["type"], true>;

const KIND = { "half-am": "first half", "half-pm": "second half",
  hours: "hours" } as const;

export const partleaveAudit = (): AuditDef => audit<PartAction>(TYPES,
  (a, c) => {
    const name = (id: string): string => c.d.employee(id).name.en;
    const emp = (id: string) => ({ kind: "employee", id,
      label: name(id), personId: id });
    if (a.type === "pl-settings") {
      return c.make("time.partleave-settings", "setup", { kind: "setting",
        id: "partleave", label: "Part-day leave settings" },
      `${c.who} saved version ${c.s.partSettings.length + 1} of the ` +
      `part-day leave settings (${a.enabled ? "on" : "off"}).`);
    }
    if (a.type === "pl-raise") {
      return c.make("time.partleave-raised", "time", emp(a.employeeId),
        `${c.who} asked for part of ${a.date} off (${KIND[a.kind]}, ` +
        `${a.leaveType} leave).`);
    }
    const r = c.s.partRequests.find((x) => x.id === a.id);
    if (r === undefined) return null;
    const sub = emp(r.employeeId);
    const of = `${r.id} of ${name(r.employeeId)} for ${r.date}`;
    switch (a.type) {
      case "pl-signoff": return c.make("time.partleave-signed-off",
        "time", sub, `${c.who} signed off part-day leave ${of}.`);
      case "pl-book": return c.make("time.partleave-booked", "time",
        sub, `${c.who} booked part-day leave ${of}.`);
      case "pl-decline": return c.make("time.partleave-declined", "time",
        sub, `${c.who} declined part-day leave ${of}. A reason was ` +
        "given.");
      case "pl-withdraw": return c.make("time.partleave-withdrawn",
        "time", sub, `${c.who} withdrew part-day leave ${of}.`);
    }
  });
