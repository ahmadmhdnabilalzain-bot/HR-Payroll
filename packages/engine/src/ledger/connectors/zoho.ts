import { perLine, twoColumns } from "./lines";
import { describe, side } from "./table";
import type { Target } from "./types";

/**
 * Zoho Books: manual journal import (year-month-day, one row per line
 * with the journal's number and notes, separate debit and credit
 * columns) and its contact import. A mapper only: no endorsement is
 * implied.
 */
const HEAD = ["Journal Date", "Journal Number", "Reference Number", "Notes",
  "Journal Type", "Currency", "Account", "Description", "Contact Name",
  "Debit", "Credit", "Project Name"];

export const ZOHO: Target = {
  id: "zoho", name: "Zoho Books", header: HEAD,
  lines: (js, o) => perLine(js, (j, l) => ({
    cells: [j.date, j.number, j.reference, j.source, "both", o.currency,
      o.accountOf(l.account)!.name, describe(j), "", side(l.debit),
      side(l.credit), ""],
    debit: l.debit, credit: l.credit })),
  readBack: (r) => twoColumns(r, 9, 10),
  supplier: { header: ["Contact Name", "Contact Type", "Email", "Phone",
    "Contact Number", "Currency Code", "Payment Terms"],
  columns: ["name", { fixed: "vendor" }, "email", "phone", "code",
    "currency", "terms"],
  required: ["name"] },
  customer: { header: ["Contact Name", "Contact Type", "Email", "Phone",
    "Contact Number", "Currency Code", "Payment Terms"],
  columns: ["name", { fixed: "customer" }, "email", "phone", "code",
    "currency", "terms"],
  required: ["name"] },
};
