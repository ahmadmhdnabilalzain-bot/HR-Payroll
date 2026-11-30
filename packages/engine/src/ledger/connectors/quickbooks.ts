import { perLine, twoColumns } from "./lines";
import { describe, mdy, side } from "./table";
import type { Target } from "./types";

/**
 * QuickBooks Online: journal entry import (a journal number on every
 * line, month/day/year, separate debit and credit columns, the account
 * by its name) and its vendor and customer lists. A mapper only: no
 * endorsement is implied.
 */
const HEAD = ["*JournalNo", "*JournalDate", "*AccountName", "*Debits",
  "*Credits", "Description", "Name", "Currency", "Location", "Class"];

export const QUICKBOOKS: Target = {
  id: "quickbooks", name: "QuickBooks", header: HEAD,
  lines: (js, o) => perLine(js, (j, l) => ({
    cells: [j.number, mdy(j.date), o.accountOf(l.account)!.name,
      side(l.debit), side(l.credit), describe(j), "", o.currency, "", ""],
    debit: l.debit, credit: l.credit })),
  readBack: (r) => twoColumns(r, 3, 4),
  supplier: { header: ["Vendor", "Email", "Phone", "Account no.",
    "Currency", "Terms"],
  columns: ["name", "email", "phone", "code", "currency", "terms"],
  required: ["name"] },
  customer: { header: ["Customer", "Email", "Phone", "Account no.",
    "Currency", "Terms"],
  columns: ["name", "email", "phone", "code", "currency", "terms"],
  required: ["name"] },
};
