import type { DocClass, DocKind } from "./types";

/**
 * What each kind of document is: its name, who may open it (class),
 * how many pages the sample has and whether the number is held back
 * until a logged Show. One table, read by the catalogue, the access
 * rules, the finder and the audit lines.
 */
export interface KindMeta {
  title: string;
  cls: DocClass;
  pages: number;
  /** Identity paper: number partly hidden until Show. */
  sensitive?: true;
  /** Salary figures on the page (Hide amounts masks them). */
  pay?: true;
  /** Held per person but not in the expiry feed. */
  person?: true;
  /** Named by a free label (receipt, quotation...) not a data row. */
  adHoc?: true;
}

export const KINDS: Record<DocKind, KindMeta> = {
  passport: { title: "Passport", cls: "id", pages: 2, sensitive: true },
  "residence-visa": { title: "Residence visa", cls: "id", pages: 1,
    sensitive: true },
  "emirates-id": { title: "Emirates ID", cls: "id", pages: 2,
    sensitive: true },
  "labour-card": { title: "Labour card", cls: "id", pages: 1,
    sensitive: true },
  "medical-insurance": { title: "Medical insurance card", cls: "id",
    pages: 2, sensitive: true },
  "trade-licence": { title: "Trade licence", cls: "company", pages: 1 },
  "establishment-card": { title: "Establishment card", cls: "company",
    pages: 1 },
  "vehicle-registration": { title: "Vehicle registration card",
    cls: "company", pages: 1 },
  "vehicle-insurance": { title: "Vehicle insurance certificate",
    cls: "company", pages: 1 },
  contract: { title: "Employment contract", cls: "pay", pages: 3,
    pay: true, person: true },
  certificate: { title: "Certificate", cls: "id", pages: 1,
    person: true },
  photo: { title: "Photo", cls: "id", pages: 1, person: true },
  payslip: { title: "Payslip", cls: "pay", pages: 1, pay: true,
    person: true },
  letter: { title: "Letter", cls: "id", pages: 1 },
  esign: { title: "Signed document", cls: "id", pages: 1 },
  "gov-letter": { title: "Government letter", cls: "case", pages: 1 },
  policy: { title: "Policy", cls: "policy", pages: 1 },
  receipt: { title: "Receipt", cls: "claim", pages: 1, adHoc: true },
  "request-file": { title: "Request attachment", cls: "claim",
    pages: 1, adHoc: true },
  quotation: { title: "Quotation", cls: "company", pages: 1,
    adHoc: true },
  invoice: { title: "Invoice", cls: "company", pages: 1, adHoc: true },
  "pro-case": { title: "PRO case file", cls: "case", pages: 1,
    adHoc: true },
  "fine-notice": { title: "Fine notice", cls: "case", pages: 1,
    adHoc: true },
  "it-file": { title: "IT file", cls: "it", pages: 1, adHoc: true },
};

export const KIND_LIST = Object.keys(KINDS) as DocKind[];

export const isDocKind = (x: string): x is DocKind =>
  Object.prototype.hasOwnProperty.call(KINDS, x);

/** The Files screen's name for the three papers it versions. */
export const FILES_TYPE: Partial<Record<DocKind, string>> = {
  passport: "Passport", "residence-visa": "Residence visa",
  "emirates-id": "Emirates ID" };

/** The paper kind a Files-screen type word names. */
export const kindOfType = (type: string): DocKind | null =>
  (Object.entries(FILES_TYPE).find(([, v]) => v === type)?.[0] as
    DocKind | undefined) ?? null;

/** The page of the sample that holds a field (0 is the first). */
export function fieldPage(kind: DocKind, field: string): number {
  return kind === "contract" && field === "salary" ? 1 : 0;
}
