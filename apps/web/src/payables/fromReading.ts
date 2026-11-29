import { isValidIsoDate } from "@payroll/engine";
import { billReadingFrom, type ReaderResult } from "../api/contract";
import type { Draft, Reading } from "../docread/docread-state";
import { parseFils } from "../docread/money";
import type { ReadField } from "../docread/types";
import type { Fils, Supplier } from "./model";
import type { BillInput } from "./state";

/**
 * A signed-off supplier-invoice draft from the document reader, as a
 * DRAFT bill. The reader's result goes through the contract's own
 * mapper (`billReadingFrom`), the same one the API uses: amounts lose
 * only grouping commas, spaces and "AED"; a line's VAT is never worked
 * out (it is empty until a person types it or asks the engine); and
 * every line starts with no account and no tax code decided (`UND`).
 * Nothing is submitted, signed off or booked here.
 */
export interface FromReading {
  input: BillInput;
  /** The supplier on file with this TRN, if any. */
  supplierId: string | null;
  /** What to prefill when the supplier is new. */
  supplier: { name: string; trn: string; address: string; iban: string };
  /** The total the document prints, for the person to compare. */
  statedVat: Fils | null;
  /** Codes of fields the mapper dropped or could not read. */
  notes: string[];
}

export type FromReadingResult = { ok: true; value: FromReading } |
  { ok: false; code: string };

const DEMO_ENTITY = "00000000-0000-4000-8000-000000000001";

const digits = (t: string): string => t.replace(/\D/g, "");

const amount = (t: string | undefined): Fils | null => {
  if (t === undefined) return null;
  const n = parseFils(t);
  return n === null || n > 1_000_000_000_000 ? null : Number(n);
};

export function fromReading(d: Draft, r: Reading | undefined,
  suppliers: readonly Supplier[]): FromReadingResult {
  const real = r !== undefined && /^[0-9a-f]{64}$/.test(r.hash) ? r.hash
    : null;
  const marks = new Map<string, ReadField>();
  if (r?.result.ok === true) {
    for (const f of r.result.fields) marks.set(f.key, f);
  }
  const result: ReaderResult = { ok: true, docClass: "invoice",
    fields: Object.entries(d.values).filter(([, v]) => v !== undefined &&
      v !== "").map(([key, value]) => {
      const was = marks.get(key);
      return { key, value: value as string,
        confidence: was?.confidence ?? "check",
        source: was?.source ?? "manual",
        region: was?.region == null ? null : { page: was.region.page } };
    }),
    lines: d.lines.map((l) => ({ description: l.description, qty: l.qty,
      unit: l.unit, amount: l.amount })) };
  const m = billReadingFrom(result, { entityId: DEMO_ENTITY,
    readerId: "demo", readerKind: "demo", fileId: null,
    sha256: real ?? "0".repeat(64) });
  if (!m.ok) return { ok: false, code: m.code };
  const f = m.body.reading.fields;
  const trn = digits(f.trn?.value ?? "");
  const known = trn === "" ? undefined : suppliers.find((x) => x.trn === trn);
  const date = (v: string | undefined): string =>
    v !== undefined && isValidIsoDate(v) ? v : "";
  const lines = m.body.reading.lines.map((l) => ({
    description: l.description, net: amount(l.net) ?? 0, vat: null,
    account: "", taxCode: "UND" as const }));
  return { ok: true, value: {
    input: { id: "", supplierId: known?.id ?? "", number: f.number?.value ?? "",
      issueDate: date(f.issueDate?.value), dueDate: date(f.dueDate?.value),
      lines, printedTotal: amount(f.total?.value), source: "reading",
      fromDraft: d.id, fileHash: real },
    supplierId: known?.id ?? null,
    supplier: { name: f.supplier?.value ?? "", trn,
      address: f.address?.value ?? "",
      iban: (f.iban?.value ?? "").replace(/\s+/g, "") },
    statedVat: amount(f.vat?.value),
    notes: m.notes.map((n) => `${n.code}:${n.key}`) } };
}
