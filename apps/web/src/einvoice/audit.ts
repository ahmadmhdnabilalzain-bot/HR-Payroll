import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import type { EinvAction } from "./state";

/**
 * The audit line for each step: who made which file or report, how many
 * invoices, and the file's checksum. Never an amount, a TRN or an
 * invoice's content: the trail is read by roles that may not see pay.
 * Nothing here was sent anywhere, and the line says so.
 */
export function einvAudit(a: EinvAction, c: AuditCtx): AuditAddition | null {
  const { make, who } = c;
  const e = a.entry;
  const subject = (label: string): AuditAddition["subject"] =>
    ({ kind: "invoice-export", id: e.file, label });
  if (e.kind === "verify") {
    return make("pay.invoice-file-verified", "pay",
      subject("Invoice export file"),
      `${who} checked the file ${e.file} against a checksum: ` +
      `${e.matched ? "it matches" : "it does not match"}. Nothing was ` +
      "changed or sent.");
  }
  const what = e.format === "pdf" ? "the e-invoicing readiness report"
    : `a ${e.format.toUpperCase()} file of ${e.invoices} checked ` +
      `invoice${e.invoices === 1 ? "" : "s"} (${e.scope}` +
      `${e.onlyPassing ? ", passing only" : ""})`;
  return make("pay.invoice-exported", "pay", subject(
    e.format === "pdf" ? "E-invoicing report" : "Invoice export"),
  `${who} made ${what}, file ${e.file}` + (e.checksum === "" ? ""
    : `, checksum ${e.checksum.slice(0, 16)}`) + ". A generic " +
    "structured export: nothing was sent to any authority or provider.");
}
