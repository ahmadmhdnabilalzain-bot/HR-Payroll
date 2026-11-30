import { perLine, twoColumns } from "./lines";
import { describe, side, ymdSlash } from "./table";
import type { Target } from "./types";

/**
 * Oracle: the general ledger journal import interface (a status of NEW,
 * a ledger, accounting date as year/month/day, the account in segment 1,
 * entered debit and credit). Supplier and customer files follow the
 * product's own sheet names. A mapper only: not certified or endorsed.
 */
const HEAD = ["STATUS", "LEDGER_ID", "ACCOUNTING_DATE", "CURRENCY_CODE",
  "DATE_CREATED", "ACTUAL_FLAG", "USER_JE_CATEGORY_NAME",
  "USER_JE_SOURCE_NAME", "SEGMENT1", "ENTERED_DR", "ENTERED_CR",
  "REFERENCE1", "REFERENCE4", "REFERENCE10"];

export const ORACLE: Target = {
  id: "oracle", name: "Oracle", header: HEAD,
  lines: (js, o) => perLine(js, (j, l) => ({
    cells: ["NEW", 1, ymdSlash(j.date), o.currency, ymdSlash(j.date), "A",
      "Payroll", "Spreadsheet", o.accountOf(l.account)!.code,
      side(l.debit), side(l.credit), j.number, j.source, describe(j)],
    debit: l.debit, credit: l.credit })),
  readBack: (r) => twoColumns(r, 9, 10),
  supplier: { header: ["Supplier Name", "Supplier Number", "Email Address",
    "Phone Number", "Payment Currency", "Payment Terms"],
  columns: ["name", "code", "email", "phone", "currency", "terms"],
  required: ["name", "code"] },
  customer: { header: ["Customer Name", "Account Number", "Email Address",
    "Phone Number", "Currency", "Payment Terms"],
  columns: ["name", "code", "email", "phone", "currency", "terms"],
  required: ["name", "code"] },
};
