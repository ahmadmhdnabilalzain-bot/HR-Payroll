import { audit, type AuditDef } from "../kernel/define";
import type { PreAction } from "./state";
import { joinerName } from "./joiner";

/**
 * One audit line per pre-boarding action. Lines name the joiner and the
 * action only: never personal details, file names, reasons or notes.
 */
const TYPES: Record<PreAction["type"], true> = { "pre-settings": true,
  "pre-start": true, "pre-upload": true, "pre-verify": true,
  "pre-reject": true, "pre-personal": true, "pre-sign": true,
  "pre-remind": true, "pre-revoke": true, "pre-dayone": true };


export const preboardingAudit = (): AuditDef => audit<PreAction>(TYPES,
  (a, c) => {
    const pack = (id: string) => c.s.prePacks.find((x) => x.id === id);
    const who = (id: string): string => {
      const x = pack(id);
      return x === undefined ? id : joinerName(c.d, x.joinerId);
    };
    const subject = (id: string) => {
      const x = pack(id);
      return x === undefined
        ? { kind: "setting", id, label: id }
        : { kind: "employee", id: x.joinerId,
          label: joinerName(c.d, x.joinerId), personId: x.joinerId };
    };
    switch (a.type) {
      case "pre-settings": return c.make("preboarding.settings", "setup",
        { kind: "setting", id: "preboarding", label: "Pre-boarding" },
        `${c.who} switched pre-boarding ${a.enabled ? "on" : "off"}.`);
      case "pre-start": return c.make("preboarding.started", "people",
        { kind: "employee", id: a.joinerId,
          label: joinerName(c.d, a.joinerId), personId: a.joinerId },
        `${c.who} started a pre-boarding pack for ` +
        `${joinerName(c.d, a.joinerId)}.`);
      case "pre-dayone": return c.make("preboarding.dayone", "people",
        subject(a.id), `${c.who} created the employee record for ` +
        `${who(a.id)}.`);
      case "pre-upload": return c.make("preboarding.uploaded", "people",
        subject(a.id), `A paper was uploaded for ${who(a.id)}.`);
      case "pre-verify": return c.make("preboarding.verified", "people",
        subject(a.id), `${c.who} verified a paper for ${who(a.id)}.`);
      case "pre-reject": return c.make("preboarding.rejected", "people",
        subject(a.id), `${c.who} rejected a paper for ${who(a.id)}.`);
      case "pre-personal": return c.make("preboarding.personal", "people",
        subject(a.id), `Personal details were given for ${who(a.id)}.`);
      case "pre-sign": return c.make("preboarding.signed", "people",
        subject(a.id), `${who(a.id)} signed a document in pre-boarding.`);
      case "pre-remind": return c.make("preboarding.reminded", "people",
        subject(a.id), `${c.who} sent a pre-boarding reminder to ` +
        `${who(a.id)}.`);
      case "pre-revoke": return c.make("preboarding.revoked", "people",
        subject(a.id), `${c.who} stopped the pre-boarding link for ` +
        `${who(a.id)}.`);
    }
  });
