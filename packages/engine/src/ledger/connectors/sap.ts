import { perLine, twoColumns } from "./lines";
import { describe, ymd8 } from "./table";
import type { Target } from "./types";

/**
 * SAP Business One: journal entry upload (a record key per journal, a
 * line number from 0, yearmonthday dates, both amount columns on every
 * line) and its business partner master (a card code, type S or C). A
 * mapper only: no endorsement is implied.
 */
const HEAD = ["RecordKey", "LineNum", "ReferenceDate", "DueDate", "TaxDate",
  "Memo", "AccountCode", "Debit", "Credit", "LineMemo", "Reference1"];

export const SAP: Target = {
  id: "sap", name: "SAP", header: HEAD,
  lines: (js, o) => perLine(js, (j, l, ji, li) => ({
    cells: [ji + 1, li, ymd8(j.date), ymd8(j.date), ymd8(j.date),
      j.source, o.accountOf(l.account)!.code, { fils: l.debit },
      { fils: l.credit }, describe(j), j.number],
    debit: l.debit, credit: l.credit })),
  readBack: (r) => twoColumns(r, 7, 8),
  supplier: { header: ["CardCode", "CardName", "CardType", "EmailAddress",
    "Phone1", "Currency", "PayTermsGrpCode"],
  columns: ["code", "name", { fixed: "S" }, "email", "phone", "currency",
    "terms"],
  required: ["code", "name"] },
  customer: { header: ["CardCode", "CardName", "CardType", "EmailAddress",
    "Phone1", "Currency", "PayTermsGrpCode"],
  columns: ["code", "name", { fixed: "C" }, "email", "phone", "currency",
    "terms"],
  required: ["code", "name"] },
};
