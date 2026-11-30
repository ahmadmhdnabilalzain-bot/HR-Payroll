import { perLine } from "./lines";
import { dmy, describe, filsOf } from "./table";
import type { Target } from "./types";

/**
 * Xero: manual journal import (one signed amount per line, debits
 * positive and credits negative, the date as day/month/year) and its
 * contact import. A mapper only: the layout is modelled on the
 * product's published import format, not certified or endorsed.
 */
const HEAD = ["*Narration", "*Date", "Description", "*AccountCode",
  "*TaxRate", "*Amount", "TrackingName1", "TrackingOption1"];

export const XERO: Target = {
  id: "xero", name: "Xero", header: HEAD,
  lines: (js, o) => perLine(js, (j, l) => ({
    cells: [`${j.number} ${j.source}`, dmy(j.date), describe(j),
      o.accountOf(l.account)!.code, "Tax Exempt",
      { fils: l.debit - l.credit }, "", ""],
    debit: l.debit, credit: l.credit })),
  readBack: (r) => {
    const v = filsOf(r[5] ?? "");
    return v === null ? null : v >= 0n ? { debit: v, credit: 0n }
      : { debit: 0n, credit: -v };
  },
  supplier: { header: ["*ContactName", "EmailAddress", "PhoneNumber",
    "AccountNumber", "DefaultCurrency", "BillsDueDateDays"],
  columns: ["name", "email", "phone", "code", "currency", "terms"],
  required: ["name"] },
  customer: { header: ["*ContactName", "EmailAddress", "PhoneNumber",
    "AccountNumber", "DefaultCurrency", "SalesDueDateDays"],
  columns: ["name", "email", "phone", "code", "currency", "terms"],
  required: ["name"] },
};
