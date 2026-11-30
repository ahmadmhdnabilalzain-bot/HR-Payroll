import { perLine, twoColumns } from "./lines";
import { describe, side } from "./table";
import type { Target } from "./types";

/**
 * Odoo: journal entry import (the entry's number, date, reference and
 * journal on its first line only, then its items by account code) and
 * its partner import with a supplier or customer rank. A mapper only:
 * not certified or endorsed.
 */
const HEAD = ["Number", "Date", "Reference", "Journal",
  "Journal Items/Account", "Journal Items/Label", "Journal Items/Debit",
  "Journal Items/Credit", "Journal Items/Partner"];

export const ODOO: Target = {
  id: "odoo", name: "Odoo", header: HEAD,
  lines: (js, o) => perLine(js, (j, l, _ji, li) => ({
    cells: li === 0
      ? [j.number, j.date, j.reference, "Miscellaneous Operations",
        o.accountOf(l.account)!.code, describe(j), side(l.debit),
        side(l.credit), ""]
      : ["", "", "", "", o.accountOf(l.account)!.code, describe(j),
        side(l.debit), side(l.credit), ""],
    debit: l.debit, credit: l.credit })),
  readBack: (r) => twoColumns(r, 6, 7),
  supplier: { header: ["Name", "Company Type", "Email", "Phone",
    "Reference", "Supplier Rank", "Payment Terms"],
  columns: ["name", { fixed: "company" }, "email", "phone", "code",
    { fixed: "1" }, "terms"],
  required: ["name"] },
  customer: { header: ["Name", "Company Type", "Email", "Phone",
    "Reference", "Customer Rank", "Payment Terms"],
  columns: ["name", { fixed: "company" }, "email", "phone", "code",
    { fixed: "1" }, "terms"],
  required: ["name"] },
};
