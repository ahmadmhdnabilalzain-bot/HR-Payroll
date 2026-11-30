import type { AuditAddition } from "../../demo/audit-state";
import type { AuditCtx } from "../../kernel/define";
import { mayEdit, nextElId, type ElAction } from "./state";
import { whyNotInput } from "./model";

const KIND: Record<string, string> = { recurring: "recurring earning",
  unit: "paid per unit", "air-ticket": "air-ticket allowance",
  "basic-from-gross": "basic from gross" };

/**
 * The audit line for each pay element action. It names the element by
 * its id and kind, never an amount or the person (the trail is read by
 * roles that may not see pay). Called with the state from before the
 * action; a refused action writes nothing.
 */
export function elementsAudit(a: ElAction, c: AuditCtx):
  AuditAddition | null {
  const { make, who, s } = c;
  if (!mayEdit(s)) return null;
  const list = s.payElements.items;
  const subject = (id: string): AuditAddition["subject"] =>
    ({ kind: "pay-element", id, label: `Pay element ${id}` });
  switch (a.type) {
    case "pel-create": {
      if (whyNotInput(a.input) !== null) return null;
      const id = nextElId(s.payElements.seq);
      return make("pay.element-created", "pay", subject(id),
        `${who} created pay element ${id} (${KIND[a.input.kind]}), ` +
        `from ${a.input.start}.`);
    }
    case "pel-change": {
      const x = list.find((r) => r.id === a.id);
      if (x === undefined || x.ended !== null ||
        whyNotInput(a.input) !== null) return null;
      return make("pay.element-changed", "pay", subject(a.id),
        `${who} changed pay element ${a.id} (${KIND[a.input.kind]}).`);
    }
    case "pel-end": {
      const x = list.find((r) => r.id === a.id);
      if (x === undefined || x.ended !== null || a.month < x.start) {
        return null;
      }
      return make("pay.element-ended", "pay", subject(a.id),
        `${who} ended pay element ${a.id} after ${a.month}. The record ` +
        "is kept.");
    }
    case "pel-setting": {
      const onOff = (b: boolean) => b ? "on" : "off";
      return make("pay.element-setting", "setup", { kind: "setting",
        id: "payroll.payElements", label: "Pay elements settings" },
      `${who} saved the pay elements settings: next run ` +
        `${onOff(a.useInNextRun)}, contribution lines ` +
        `${onOff(a.showContrib)}.`);
    }
  }
}
