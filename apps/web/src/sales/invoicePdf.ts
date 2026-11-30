import { fils } from "@payroll/engine";
import type { PdfDoc } from "../pdf";
import type { Customer, InvoiceView } from "./model";
import { lineNet, pct, rateSource, totalsOf } from "./vat";
import { fmtTrn } from "./util";
import type { Say } from "./words";

/**
 * The printed invoice: a tax invoice layout for the company's records,
 * on the letterhead. It is a print of what the books hold; it is not
 * sent anywhere and makes no claim that anyone has accepted it. The
 * screen's own lines and totals make it, so the two agree.
 */
export function invoicePdf(i: InvoiceView, c: Customer | undefined,
  say: Say, lang: "en" | "ar", day: (d: string) => string): PdfDoc {
  const t = totalsOf(i.lines, i.date);
  const r = rateSource(i.date);
  const f = (n: number) => ({ fils: fils(BigInt(n)) });
  return {
    kind: "report",
    title: say("pdf.title", { no: i.number === "" ? say("inv.noNumber")
      : i.number }),
    subtitle: say("pdf.subtitle"),
    ...(i.number === "" ? {} : { reference: i.number }),
    ...(lang === "ar" ? { lang } : {}),
    meta: [[say("pdf.customer"), c === undefined ? "-" : lang === "ar" &&
      c.nameAr !== "" ? c.nameAr : c.name],
    [say("pdf.customerTrn"), c === undefined || c.trn === "" ? "-"
      : fmtTrn(c.trn)],
    [say("doc.date"), day(i.date)], [say("inv.due"), day(i.dueDate)]],
    sections: [
      { table: { columns: [say("doc.description"), say("doc.qty"),
        say("doc.unitPrice"), say("doc.taxCode"), say("doc.net"),
        say("doc.vat")], rows: i.lines.map((l) => [l.description, l.qty,
        f(l.unitPrice), l.taxCode, f(lineNet(l)),
        f(t.byLine[l.id] ?? 0)]),
      align: ["start", "end", "end", "start", "end", "end"],
      money: [2, 4, 5] } },
      { kvs: [[say("doc.net"), f(t.net)], [say("doc.vat"), f(t.vat)],
        [say("doc.total"), f(t.total)]] },
      { paragraphs: [
        r === null ? "" : say("pdf.rate", { rate: pct(r.bps),
          note: r.note }),
        ...(i.void === null ? [] : [say("pdf.void", { reason:
          i.void.reason, cn: i.void.creditNo || "-" })]),
        say("pdf.records")].filter((x) => x !== "") },
    ],
  };
}
