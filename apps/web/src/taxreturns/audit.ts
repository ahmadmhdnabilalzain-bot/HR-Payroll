import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import { signOf, type RetKind } from "./model";
import { retKey, type TaxAction } from "./state";

/**
 * The audit line for every step of the tax returns. It names the
 * return and its period, never an amount (the trail is read by roles
 * that may not see pay or money), never a reason's text, and never
 * says an authority received, filed or accepted anything: a return is
 * "prepared for filing". Called with the state from before the action.
 */
const NAME: Record<RetKind, string> = {
  vat: "VAT return", ct: "Corporate tax return",
};

function subject(ret: RetKind, key: string): AuditAddition["subject"] {
  const start = key.split(":")[1] ?? "";
  return { kind: "tax-return", id: key,
    label: `${NAME[ret]}, period from ${start}` };
}

const stepLine = (who: string, n: number, name: string): string =>
  n === 0 ? `${who} prepared the ${name} and sent it for review.`
    : n === 1 ? `${who} reviewed the ${name} and sent it to the General ` +
      "manager."
      : `${who} gave the final sign-off to the ${name}. It is prepared ` +
        "for filing.";

function chainLine(a: TaxAction, c: AuditCtx, ret: RetKind,
  key: string): AuditAddition | null {
  const { make, who } = c;
  const r = signOf(c.s.taxReturns, key);
  const sub = subject(ret, key);
  const n = r.signs.findIndex((x) => x === null);
  switch (a.type) {
    case "tax-step": return make(`tax.${ret}-step`, "pay", sub,
      stepLine(who, n, NAME[ret]));
    case "tax-undo": return make(`tax.${ret}-step-undone`, "pay", sub,
      `${who} took back their step on the ${NAME[ret]}.`);
    case "tax-decline": return make(`tax.${ret}-declined`, "pay", sub,
      `${who} declined the ${NAME[ret]} with a reason and sent it back ` +
      "to the preparer. A reason was given.");
    default: return null;
  }
}

export function taxAudit(a: TaxAction, c: AuditCtx): AuditAddition | null {
  const { make, who } = c;
  const ret: RetKind = a.type === "tax-claim" || a.type === "tax-portal"
    ? "vat" : a.type === "tax-adj-add" || a.type === "tax-adj-remove" ||
      a.type === "tax-sbr" ? "ct" : a.ret;
  const key = retKey(ret, a.asOf);
  const sub = subject(ret, key);
  switch (a.type) {
    case "tax-claim": return make("tax.vat-claim", "pay", sub,
      `${who} ${a.claim === null ? "cleared the input tax decision"
        : a.claim === "full" ? "claimed the input tax"
          : "claimed no input tax"} on one purchase (${a.docId}).`);
    case "tax-portal": return make("tax.vat-portal-box", "pay", sub,
      `${who} ${a.entry.kind === "not-entered" ? "cleared"
        : a.entry.kind === "none" ? "recorded nothing this period for"
          : "entered from the authority's portal"} box ${a.box}.`);
    case "tax-adj-add": return make("tax.ct-adjustment-added", "pay", sub,
      `${who} added an adjustment (${a.effect === "add" ? "added back"
        : "deducted"}) to the corporate tax workings.`);
    case "tax-adj-remove": return make("tax.ct-adjustment-removed", "pay",
      sub, `${who} removed adjustment ${a.id} from the corporate tax ` +
      "workings.");
    case "tax-sbr": return make("tax.ct-relief", "pay", sub,
      `${who} ${a.sbr.elected ? "chose" : "did not choose"} small ` +
      "business relief and recorded its answers.");
    case "tax-pdf": return make(`tax.${ret}-pdf`, "pay", sub,
      `${who} made the ${a.lang === "ar" ? "Arabic" : "English"} PDF of ` +
      `the ${NAME[ret]} (prepared for filing).`);
    default: return chainLine(a, c, ret, key);
  }
}
