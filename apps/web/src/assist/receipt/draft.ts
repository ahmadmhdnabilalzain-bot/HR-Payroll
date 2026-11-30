import { sha256 } from "@payroll/tenant";
import type { Who } from "../../docread/access";
import type { Draft, Reading, Values }
  from "../../docread/docread-state";
import type { FieldKey, ReadField } from "../../docread/types";
import type { Form } from "./form";
import type { Parsed } from "./types";

/**
 * A scanned receipt as the document reader's own records, so it lands in
 * the existing expense flow: a reading (what was read, with a mark per
 * field) and a draft for the "expense" target. My expenses opens the
 * claim form already filled from that draft; the claim then goes down
 * the usual sign-off chain. Pure: ids come from the caller.
 */
export const textHash = (text: string): string => sha256(text);

const MARK = { found: "sure", guessed: "check", missing: "check" } as const;

export interface Made { reading: Reading; draft: Draft }

export function valuesOfForm(f: Form): Values {
  const v: Values = { supplier: f.merchant.trim(), issueDate: f.date,
    currency: f.currency.trim().toUpperCase(), total: f.total.trim() };
  if (f.vat.trim() !== "") v.vat = f.vat.trim();
  if (f.category !== "") v.docType = f.category;
  return v;
}

export function makeDraft(a: { id: string; text: string; form: Form;
  read: Parsed; by: string; role: Who; on: string }): Made {
  const values = valuesOfForm(a.form);
  const conf = (k: keyof Parsed) => MARK[a.read[k].confidence];
  const map: [FieldKey, keyof Parsed][] = [["supplier", "merchant"],
    ["issueDate", "date"], ["currency", "currency"], ["total", "total"],
    ["vat", "vat"], ["docType", "category"]];
  const fields: ReadField[] = map.flatMap(([key, p]) => {
    const value = values[key];
    return value === undefined ? [] : [{ key, value, confidence: conf(p),
      basis: `Receipt scanner, ${a.read[p].confidence}: ${a.read[p].basis}`,
      source: "text-layer" as const, region: null }];
  });
  const reading: Reading = { id: a.id, bundleId: null,
    fileName: "Receipt (text)", mime: "text/plain",
    size: new TextEncoder().encode(a.text).length, hash: textHash(a.text),
    on: a.on, by: a.by, role: a.role, target: "expense", subject: null,
    result: { ok: true, docClass: "receipt", classBasis: "Receipt text " +
      "read by the scanner rules", language: /[؀-ۿ]/.test(a.text)
      ? "ar" : "en", pages: [], fields, lines: [], notes: [] },
    edits: {}, status: "review", reason: "", draftId: null };
  const draft: Draft = { id: `${a.id}-d`, readingId: a.id,
    target: "expense", subject: null, values, lines: [], state: "draft",
    by: a.by, role: a.role, on: a.on, decidedBy: null, decidedOn: null,
    reason: "", ref: null };
  return { reading, draft };
}
