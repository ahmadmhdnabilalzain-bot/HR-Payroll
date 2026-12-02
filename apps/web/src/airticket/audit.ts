import { audit, type AuditDef } from "../kernel/define";
import type { AirticketAction } from "./state";

/**
 * One audit line per action (EXP-017). Lines name the person and the
 * claim number; never an amount, a route, a file name or free text.
 */
const TYPES: Record<AirticketAction["type"], true> = { "at-settings": true,
  "at-entitle": true, "at-claim": true, "at-claim-sign": true,
  "at-claim-decline": true, "at-claim-book": true, "at-link": true };

export const airticketAudit = (): AuditDef => audit<AirticketAction>(TYPES,
  (a, c) => {
    const name = (id: string): string => c.d.employee(id).name.en;
    const emp = (id: string) => ({ kind: "employee", id,
      label: name(id), personId: id });
    const claim = (id: string) => c.s.atClaims.find((x) => x.id === id);
    const forClaim = (id: string) => {
      const x = claim(id);
      return x === undefined ? { kind: "setting", id, label: id }
        : emp(x.employeeId);
    };
    const of = (id: string): string => {
      const x = claim(id);
      return x === undefined ? id : `${id} of ${name(x.employeeId)}`;
    };
    switch (a.type) {
      case "at-settings": return c.make("airticket.settings", "setup",
        { kind: "setting", id: "airticket", label: "Air ticket" },
        `${c.who} saved version ${c.s.atSettings.length + 1} of the air ` +
        `ticket settings (${a.enabled ? "on" : "off"}).`);
      case "at-entitle": return c.make("airticket.entitled", "people",
        emp(a.employeeId), `${c.who} saved air ticket terms for ` +
        `${name(a.employeeId)}.`);
      case "at-claim": return c.make("airticket.claimed", "people",
        emp(a.employeeId), `${c.who} claimed an air ticket against the ` +
        `allowance of ${name(a.employeeId)}.`);
      case "at-claim-sign": return c.make("airticket.signed-off",
        "people", forClaim(a.id),
        `${c.who} signed off air ticket claim ${of(a.id)}.`);
      case "at-claim-decline": return c.make("airticket.declined",
        "people", forClaim(a.id),
        `${c.who} declined air ticket claim ${of(a.id)}. A reason was ` +
        "given.");
      case "at-claim-book": return c.make("airticket.booked", "people",
        forClaim(a.id),
        `${c.who} booked air ticket claim ${of(a.id)}.`);
      case "at-link": return c.make("airticket.linked", "people",
        forClaim(a.id), `${c.who} linked air ticket claim ${of(a.id)} ` +
        "to a ticket request.");
    }
  });
