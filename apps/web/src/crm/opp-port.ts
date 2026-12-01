import {
  oppScope,
  type OppIn,
  type OppPatch,
  type OppPort,
  type OppScope,
} from "../kernel/opp-port";
import type { OppInput } from "./actions";
import { reduceCrm, type CrmHost } from "./state";
import { peek } from "./state-util";
import { resolveTemplate } from "./templates";
import { world } from "./world";

/**
 * The pipeline's side of the opportunity port (kernel/opp-port.ts). It
 * reads and writes the state in scope, through the same reducer the
 * screens use, so a connector run and a screen make the same record.
 * With no state in scope every read is empty and every write is null
 * or false. Installed by module.ts, which has no store: the state comes
 * from the scope the caller opened.
 */
const hostOf = (b: OppScope): CrmHost => b.state as CrmHost;

/** Puts `next` in scope when it changed; true when it did. */
function commit(b: OppScope, prev: CrmHost, next: CrmHost): boolean {
  if (next === prev) return false;
  b.state = next;
  return true;
}

export const oppPortOfPipeline: OppPort = {
  opportunities() {
    const b = oppScope();
    if (b === null) return [];
    const s = hostOf(b);
    return world(s.crm).opps.map((o) => ({ id: o.id, name: o.name,
      stage: o.stage, amountFils: o.value, closeBy: o.closeBy,
      expectedMonth: o.closeBy.slice(0, 7), owner: o.owner }));
  },

  stages() {
    const b = oppScope();
    if (b === null) return [];
    return resolveTemplate(hostOf(b).crm).stages.map((x) => ({ id: x.id,
      kind: x.kind, probability: x.probability, label: x.label }));
  },

  href: (id) => `#/crm/opportunities/${id}`,

  addOpportunity(i: OppIn) {
    const b = oppScope();
    if (b === null) return null;
    const s = hostOf(b);
    const tpl = resolveTemplate(s.crm);
    const first = tpl.stages.find((x) => x.kind === "open");
    if (first === undefined) return null;
    const id = peek(s.crm, "opp");
    const input: OppInput = { id: "", name: i.name, companyId: null,
      contactId: null, offerType: tpl.offerTypes[0]?.id ?? "",
      value: i.amountFils, closeBy: i.closeBy, values: {},
      note: i.externalId, termMonths: null };
    // The reducer records one person on a create: the owner.
    const made = reduceCrm(s, { type: "crm-opp-save", opp: input,
      by: i.owner, on: i.on });
    if (!commit(b, s, made)) return null;
    if (i.stage === first.id) return { id, stage: first.id };
    const moved = reduceCrm(made, { type: "crm-opp-move", id,
      stage: i.stage, lostReason: "", by: i.owner, on: i.on });
    if (commit(b, made, moved)) return { id, stage: i.stage };
    return { id, stage: first.id };
  },

  updateOpportunity(id: string, patch: OppPatch, by: string, on: string) {
    const b = oppScope();
    if (b === null) return false;
    const s = hostOf(b);
    const base = world(s.crm).opps.find((o) => o.id === id);
    if (base === undefined) return false;
    const input: OppInput = { id: base.id, name: patch.name ?? base.name,
      companyId: base.companyId, contactId: base.contactId,
      offerType: base.offerType, values: base.values,
      value: patch.amountFils ?? base.value,
      closeBy: patch.closeBy ?? base.closeBy, note: base.note,
      termMonths: base.termMonths };
    return commit(b, s, reduceCrm(s, { type: "crm-opp-save", opp: input,
      by, on }));
  },

  moveOpportunity(id: string, stage: string, by: string, on: string) {
    const b = oppScope();
    if (b === null) return false;
    const s = hostOf(b);
    return commit(b, s, reduceCrm(s, { type: "crm-opp-move", id, stage,
      lostReason: "", by, on }));
  },
  takeState(state) {
    const st = state as { crm: unknown };
    return { crm: st.crm };
  },
};
