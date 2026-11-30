import { perLine } from "./lines";
import { describe, filsOf, ymd8 } from "./table";
import type { Target } from "./types";

/**
 * Tally: a voucher sheet for its Journal voucher (the date as
 * yearmonthday, the ledger by name, "Dr" or "Cr" with one positive
 * amount) and a sheet of party ledgers under Sundry Creditors or Sundry
 * Debtors. A mapper only: not certified or endorsed.
 */
const HEAD = ["Voucher Date", "Voucher Type", "Voucher Number",
  "Ledger Name", "Dr/Cr", "Amount", "Narration"];

export const TALLY: Target = {
  id: "tally", name: "Tally", header: HEAD,
  lines: (js, o) => perLine(js, (j, l) => ({
    cells: [ymd8(j.date), "Journal", j.number,
      o.accountOf(l.account)!.name, l.debit > 0n ? "Dr" : "Cr",
      { fils: l.debit > 0n ? l.debit : l.credit }, describe(j)],
    debit: l.debit, credit: l.credit })),
  readBack: (r) => {
    const v = filsOf(r[5] ?? "");
    if (v === null || v < 0n) return null;
    return r[4] === "Dr" ? { debit: v, credit: 0n }
      : r[4] === "Cr" ? { debit: 0n, credit: v } : null;
  },
  supplier: { header: ["Name", "Under", "Email", "Phone", "Ledger Code",
    "Currency", "Credit Period"],
  columns: ["name", { fixed: "Sundry Creditors" }, "email", "phone", "code",
    "currency", "terms"],
  required: ["name"] },
  customer: { header: ["Name", "Under", "Email", "Phone", "Ledger Code",
    "Currency", "Credit Period"],
  columns: ["name", { fixed: "Sundry Debtors" }, "email", "phone", "code",
    "currency", "terms"],
  required: ["name"] },
};
