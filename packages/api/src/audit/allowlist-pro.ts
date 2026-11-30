/**
 * PRO share portal audit keys (LEDGER 24ae item 7): ids and words
 * only. Never the token (or its hash), an invoice number, a note, an
 * amount or a holder name.
 */
type Check = (v: unknown) => boolean;

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const oneOf = (values: readonly string[]): Check => (v) =>
  typeof v === "string" && values.includes(v);

export const PRO_AUDIT_CHECKS: Record<string, Check> = {
  proCase: (v) => typeof v === "string" && UUID_RE.test(v),
  proLink: (v) => typeof v === "string" && UUID_RE.test(v),
  proScope: oneOf(["request", "invoice"]),
  proFlags: (v) => Array.isArray(v) && v.every(oneOf(
    ["different-total", "duplicate-invoice", "different-from-payment"])),
  proMethod: oneOf(["transfer", "cheque"]),
};
