import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import { entityOf } from "./data";
import type { EntitiesAction } from "./state";

/**
 * The audit line for each action on the group. It names the record by
 * its own id and the entity by its name; it never holds an amount or a
 * rate (the trail is read by roles that may not see pay). Called with
 * the state from before the action.
 */
const nameOf = (id: string): string => entityOf(id)?.name.en ?? id;

export function entitiesAudit(a: EntitiesAction, c: AuditCtx)
  : AuditAddition | null {
  const { make, who, s } = c;
  const n = s.entities.seq;
  const pad = (p: string): string => `${p}-${String(n).padStart(4, "0")}`;
  const setting = (id: string, label: string) =>
    ({ kind: "setting", id, label });
  switch (a.type) {
    case "ent-view": return make("setup.group-view", "setup",
      setting("group-view", "Group view"),
      `${who} switched Group view ${a.on ? "on" : "off"}.`);
    case "ent-active": return null;
    case "ent-scope": return make("setup.entity-scope", "setup",
      setting(a.seat, `Seat ${a.seat}`),
      a.entityId === null
        ? `${who} lifted the entity limit on the ${a.seat} seat.`
        : `${who} limited the ${a.seat} seat to ${nameOf(a.entityId)}.`);
    case "ent-rate-add": return make("pay.rate-added", "pay",
      { kind: "rate", id: pad("RT"), label: `Exchange rate ${pad("RT")}` },
      `${who} added a ${a.ccy} exchange rate dated ${a.date}.`);
    case "ent-rate-void": return make("pay.rate-voided", "pay",
      { kind: "rate", id: a.id, label: `Exchange rate ${a.id}` },
      `${who} voided exchange rate ${a.id} with a reason.`);
    case "ent-profile-save": return make("setup.entity-profile", "setup",
      setting(a.entityId, `Entity ${nameOf(a.entityId)}`),
      `${who} changed the profile of ${nameOf(a.entityId)}.`);
    case "ent-move": return make("people.entity-move", "people",
      { kind: "staff-move", id: pad("MV"), label: `Move ${pad("MV")}`,
        personId: a.personId },
      `${who} recorded a move to ${nameOf(a.to)} from ${a.effective}.`);
    case "ent-pay-set": return make("pay.pay-currency", "pay",
      { kind: "pay-change", id: pad("PC"), label: `Pay ${pad("PC")}`,
        personId: a.personId },
      `${who} set a person's pay from ${a.from} (${a.pay.ccy}).`);
    case "ent-pay-post": return make("pay.group-pay-posted", "pay",
      { kind: "group-pay", id: pad("GP"), label: `Group pay ${pad("GP")}` },
      `${who} posted ${a.month} pay for ${nameOf(a.entityId)}.`);
    case "ent-recharge": return make("pay.recharge-posted", "pay",
      { kind: "recharge", id: pad("IC"), label: `Recharge ${pad("IC")}` },
      `${who} posted a recharge from ${nameOf(a.input.from)} to ` +
      `${nameOf(a.input.to)} as a pair of journals.`);
  }
}
