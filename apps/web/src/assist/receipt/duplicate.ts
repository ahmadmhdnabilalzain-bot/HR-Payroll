import { duplicateOf, type Dup } from "../../docread/duplicate";
import { valuesOf, type DocreadSlice } from "../../docread/docread-state";
import { parseFils } from "../../docread/money";
import type { AsksSlice } from "../../demo/asks-state";
import { showFils } from "./amount";
import type { Form } from "./form";

/**
 * Has this receipt been read or claimed already? The document reader's
 * own rule finds the same text and the same merchant and total close
 * together (docread/duplicate.ts); on top of that, the same merchant,
 * date and total is a strong match, and so is a claim already sent with
 * that date and total that names the merchant. Pure.
 */
export type ReceiptDup = null | { level: "same-file" | "same" | "near" |
  "claim"; of: string; href: string };

const key = (s: string | undefined): string =>
  (s ?? "").toLowerCase().replace(/[^a-z0-9؀-ۿ]/g, "");

/** A strong match asks for a reason before a copy is saved. */
export const strong = (d: ReceiptDup): boolean =>
  d !== null && d.level !== "near";

export function receiptDuplicate(f: Form, total: bigint | null,
  hash: string, s: DocreadSlice & Pick<AsksSlice, "catAsks">,
  me: string): ReceiptDup {
  const fromReader: Dup = duplicateOf({ id: "new", hash, live: true,
    values: { supplier: f.merchant, issueDate: f.date,
      total: total === null ? "" : showFils(total) } },
  s.readings.map((r) => ({ id: r.id, hash: r.hash, values: valuesOf(r),
    live: r.status !== "removed" })));
  const own = (id: string): string => `#/docread/r/${encodeURIComponent(id)}`;
  if (fromReader?.level === "same-file") return { level: "same-file",
    of: fromReader.of, href: own(fromReader.of) };
  if (total !== null) {
    const exact = s.readings.find((r) => {
      const v = valuesOf(r);
      return r.status !== "removed" && key(v.supplier) === key(f.merchant) &&
        v.issueDate === f.date && parseFils(v.total ?? "") === total;
    });
    if (exact !== undefined) return { level: "same", of: exact.id,
      href: own(exact.id) };
    const sent = s.catAsks.find((a) => a.employeeId === me &&
      a.claim !== undefined && a.claim.date === f.date &&
      a.claim.amount === total && key(f.merchant) !== "" &&
      key(a.claim.note).includes(key(f.merchant)));
    if (sent !== undefined) return { level: "claim", of: sent.id,
      href: `#/me/ask/${encodeURIComponent(sent.id)}` };
  }
  return fromReader === null ? null : { level: "near", of: fromReader.of,
    href: own(fromReader.of) };
}
