import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import type { MfgAction } from "./state";
import { orderOf, partOf } from "./world";

/**
 * The audit line for each step in Manufacturing: who did what to which
 * part or order. Names an item by its code and an order by its number;
 * says how many units; never holds a cost or a value. Called with the
 * state from before the action. Every action type has a line.
 */
export function mfgAudit(a: MfgAction, c: AuditCtx): AuditAddition | null {
  const m = c.s.mfg;
  const { make, who } = c;
  const pc = (id: string): string => partOf(m, id)?.code ?? "a part";
  const no = (id: string): string => orderOf(m, id)?.number ?? "an order";
  const part = (id: string, label: string): AuditAddition["subject"] =>
    ({ kind: "mfg-part", id, label });
  const ord = (id: string): AuditAddition["subject"] =>
    ({ kind: "mfg-order", id, label: no(id) });
  const mo = (code: string, id: string, text: string): AuditAddition =>
    make(`pay.mfg-${code}`, "pay", ord(id), `${who} ${text}`);
  switch (a.type) {
    case "mfg-part-add": return make("pay.mfg-part-added", "pay",
      part("new", a.fields.code.toUpperCase()), `${who} added the part ` +
      `${a.fields.code.toUpperCase()}, ${a.fields.name}.`);
    case "mfg-part-edit": return make("pay.mfg-part-edited", "pay",
      part(a.id, pc(a.id)), `${who} changed the details of part ` +
      `${pc(a.id)}.`);
    case "mfg-wc-add": return make("pay.mfg-centre-added", "pay",
      { kind: "mfg-centre", id: "new", label: a.fields.code },
      `${who} added the work centre ${a.fields.code}.`);
    case "mfg-wc-edit": return make("pay.mfg-centre-edited", "pay",
      { kind: "mfg-centre", id: a.id, label: a.id },
      `${who} changed the rates or hours of a work centre.`);
    case "mfg-bom-save": return make("pay.mfg-bom-saved", "pay",
      part(a.partId, pc(a.partId)), `${who} saved a new draft version ` +
      `of the bill of materials for ${pc(a.partId)}.`);
    case "mfg-bom-activate": return make("pay.mfg-bom-activated", "pay",
      { kind: "mfg-bom", id: a.id, label: a.id }, `${who} made a bill ` +
      "of materials version active; the one before it was retired.");
    case "mfg-bom-retire": return make("pay.mfg-bom-retired", "pay",
      { kind: "mfg-bom", id: a.id, label: a.id },
      `${who} retired a bill of materials version.`);
    case "mfg-routing-save": return make("pay.mfg-routing-saved", "pay",
      part(a.partId, pc(a.partId)), `${who} saved the routing of ` +
      `${pc(a.partId)} (${a.ops.length} steps).`);
    case "mfg-demand-add": return make("pay.mfg-demand-added", "pay",
      part(a.partId, pc(a.partId)), `${who} added demand for ${a.qty} ` +
      `units of ${pc(a.partId)}, needed ${a.date}.`);
    case "mfg-demand-remove": return make("pay.mfg-demand-removed", "pay",
      { kind: "mfg-demand", id: a.id, label: a.id },
      `${who} removed a demand line.`);
    case "mfg-oee-add": return make("pay.mfg-oee-logged", "pay",
      { kind: "mfg-centre", id: a.wcId, label: a.wcId },
      `${who} logged a shift of ${a.units} units for the OEE tile.`);
    case "mfg-mo-add": return make("pay.mfg-order-added", "pay",
      ord("new"), `${who} raised a draft production order for ${a.qty} ` +
      `of ${pc(a.partId)}, due ${a.due}.`);
    case "mfg-mo-edit": return mo("order-edited", a.id,
      `changed the draft order ${no(a.id)}.`);
    case "mfg-mo-release": return mo("order-released", a.id,
      `released ${no(a.id)}; its material is now reserved.`);
    case "mfg-mo-unrelease": return mo("order-unreleased", a.id,
      `took ${no(a.id)} back to draft; its reservation was freed.`);
    case "mfg-mo-cancel": return mo("order-cancelled", a.id,
      `cancelled ${no(a.id)}.`);
    case "mfg-mo-close": return mo("order-closed", a.id,
      `closed ${no(a.id)} on ${a.date}; the variance went to the books.`);
    case "mfg-mo-reopen": return mo("order-reopened", a.id,
      `reopened ${no(a.id)}; its variance journal was removed.`);
    case "mfg-issue": return mo("issued", a.id, `issued ${a.qty} units ` +
      `of ${pc(a.partId)} to ${no(a.id)}, dated ${a.date}.`);
    case "mfg-return": return mo("returned", a.id, `returned ${a.qty} ` +
      `units of ${pc(a.partId)} from ${no(a.id)}, dated ${a.date}.`);
    case "mfg-op-done": return mo("op-done", a.id, `finished step ` +
      `${a.seq} of ${no(a.id)} in ${a.minutes} minutes.`);
    case "mfg-op-send": return mo("op-sent", a.id, `sent step ${a.seq} ` +
      `of ${no(a.id)} to the supplier, dated ${a.date}.`);
    case "mfg-op-back": return mo("op-back", a.id, `took step ${a.seq} ` +
      `of ${no(a.id)} back from the supplier, dated ${a.date}.`);
    case "mfg-receive": return mo("received", a.id, `received ${a.qty} ` +
      `finished units from ${no(a.id)}, dated ${a.date}.`);
    case "mfg-scrap": return mo("scrapped", a.id, `recorded ${a.qty} ` +
      `scrapped units on ${no(a.id)} with a reason.`);
    case "mfg-rework": return mo("reworked", a.id, `recorded rework of ` +
      `${a.qty} units on ${no(a.id)}, ${a.minutes} minutes.`);
    case "mfg-undo": return make("pay.mfg-step-undone", "pay",
      { kind: "mfg-step", id: a.id, label: a.id }, `${who} took back a ` +
      `recorded ${a.kind} step; its journal went with it.`);
    case "mfg-mrp-run": return make("pay.mfg-mrp-run", "pay",
      { kind: "mfg-mrp", id: "run", label: "MRP run" },
      `${who} ran the material plan for ${a.horizon} days.`);
    case "mfg-plan-make": return make("pay.mfg-plan-make", "pay",
      { kind: "mfg-plan", id: a.id, label: a.id },
      `${who} turned a planned order into a draft production order.`);
    case "mfg-plan-buy": return make("pay.mfg-plan-buy", "pay",
      { kind: "mfg-plan", id: a.id, label: a.id },
      `${who} raised a purchase request from a planned order (${a.via}).`);
    case "mfg-plan-dismiss": return make("pay.mfg-plan-dismiss", "pay",
      { kind: "mfg-plan", id: a.id, label: a.id },
      `${who} dismissed a planned order.`);
  }
}
