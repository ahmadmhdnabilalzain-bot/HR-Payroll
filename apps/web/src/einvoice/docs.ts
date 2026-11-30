import type { PayablesState } from "../payables/model";
import { world } from "../payables/world";
import { SEED_SALES, SELLER } from "./seed";
import type { Doc } from "./model";

/** The company as the buyer of a supplier bill. */
export interface Company { name: string; trn: string }

export const companyOf = (name: string): Company =>
  ({ name, trn: SELLER.trn });

/**
 * Every invoice the checks read: the sample sales invoices, and the
 * supplier bills of Payables that were not declined. A bill keeps its
 * own page in Payables; a sales invoice has one here.
 */
export function docsOf(p: PayablesState, company: Company): Doc[] {
  const w = world(p);
  const bills: Doc[] = w.bills.filter((b) => b.state !== "declined")
    .map((b) => {
      const s = w.suppliers.find((x) => x.id === b.supplierId);
      return { id: b.id, kind: "supplier" as const, number: b.number,
        issueDate: b.issueDate, dueDate: b.dueDate,
        seller: { name: s?.name ?? "", trn: s?.trn ?? "" },
        buyer: { name: company.name, trn: company.trn },
        currency: "AED" as const,
        lines: b.lines.map((l) => ({ description: l.description,
          net: l.net, vat: l.vat, taxCode: l.taxCode })),
        statedTotal: b.printedTotal,
        href: `#/payables/bills/${b.id}` };
    });
  return [...SEED_SALES.map((d) => ({ ...d,
    seller: { name: company.name, trn: company.trn } })), ...bills];
}
