import { perLine, twoColumns } from "./lines";
import { describe, side } from "./table";
import type { Target } from "./types";

/**
 * Dynamics 365 Business Central: general journal lines (a template and
 * batch name, a line number in steps of 10000, a G/L account, separate
 * debit and credit amounts) and its vendor and customer cards. A mapper
 * only: no endorsement by the vendor is implied.
 */
const HEAD = ["Journal Template Name", "Journal Batch Name", "Line No.",
  "Posting Date", "Document No.", "Account Type", "Account No.",
  "Description", "Debit Amount", "Credit Amount", "Currency Code"];

const CARD = ["No.", "Name", "E-Mail", "Phone No.", "Currency Code",
  "Payment Terms Code"] as const;

export const DYNAMICS: Target = {
  id: "dynamics", name: "Dynamics", header: HEAD,
  lines: (js, o) => {
    let n = 0;
    return perLine(js, (j, l) => {
      n += 1;
      return { cells: ["GENERAL", "DEMO", n * 10000, j.date, j.number,
        "G/L Account", o.accountOf(l.account)!.code, describe(j),
        side(l.debit), side(l.credit), o.currency],
      debit: l.debit, credit: l.credit };
    });
  },
  readBack: (r) => twoColumns(r, 8, 9),
  supplier: { header: CARD,
    columns: ["code", "name", "email", "phone", "currency", "terms"],
    required: ["code", "name"] },
  customer: { header: CARD,
    columns: ["code", "name", "email", "phone", "currency", "terms"],
    required: ["code", "name"] },
};
