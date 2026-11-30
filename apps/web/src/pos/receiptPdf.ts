import { fils } from "@payroll/engine";
import type { PdfDoc } from "../pdf";
import type { Return, Sale } from "./model";
import type { Say } from "./words";

const f = (n: number) => ({ fils: fils(BigInt(n)) });

/** The VAT breakdown of lines: net and VAT by code, in code order. */
export function vatBreakdown(lines: readonly { vatCode: string; net: number;
  vat: number }[]): { code: string; net: number; vat: number }[] {
  const by = new Map<string, { net: number; vat: number }>();
  for (const l of lines) {
    const x = by.get(l.vatCode) ?? { net: 0, vat: 0 };
    by.set(l.vatCode, { net: x.net + l.net, vat: x.vat + l.vat });
  }
  return [...by].sort(([a], [b]) => a.localeCompare(b))
    .map(([code, x]) => ({ code, ...x }));
}

export interface Names { shift: string; cashier: string;
  day: (d: string) => string; footer: string }

/**
 * The printed till receipt: a print of what the till holds, headed
 * "Demo receipt". It is not sent anywhere and claims nothing about
 * anyone's acceptance of it. The screen's own lines make it, so the two
 * agree.
 */
export function salePdf(s: Sale, n: Names, say: Say, lang: "en" | "ar")
  : PdfDoc {
  const name = (l: { name: string; nameAr: string }): string =>
    lang === "ar" && l.nameAr !== "" ? l.nameAr : l.name;
  return {
    kind: "report", title: say("rc.pdfTitle", { no: s.number }),
    subtitle: say("rc.demo"), reference: s.number,
    ...(lang === "ar" ? { lang } : {}),
    meta: [[say("rc.number"), s.number], [say("rc.shift"), n.shift],
      [say("rc.cashier"), n.cashier], [say("rc.date"), n.day(s.date)]],
    sections: [
      { table: { columns: [say("rc.item"), say("rc.qty"),
        say("rc.unit"), say("rc.vatCode"), say("t.net"), say("t.vat")],
      rows: s.lines.map((l) => [name(l), l.qty, f(l.unitPrice), l.vatCode,
        f(l.net), f(l.vat)]),
      align: ["start", "end", "end", "start", "end", "end"],
      money: [2, 4, 5] } },
      { heading: say("rc.vatBreakdown"), table: { columns: [
        say("rc.vatCode"), say("t.net"), say("t.vat")],
      rows: vatBreakdown(s.lines).map((b) => [b.code, f(b.net), f(b.vat)]),
      money: [1, 2] } },
      { kvs: [[say("t.subtotal"), f(s.subtotal)],
        [say("t.discount"), f(s.lineDisc + s.saleDisc)],
        [say("t.net"), f(s.net)], [say("t.vat"), f(s.vat)],
        [say("t.total"), f(s.total)]] },
      { heading: say("rc.payments"), kvs: s.payments.map((p) =>
        [p.method === "cash" ? say("pay.cash") : say("rc.cardLine",
          { ref: p.ref }), f(p.amount)]) },
      { paragraphs: [n.footer, say("rc.demoNote")].filter((x) => x !== "") },
    ],
  };
}

/** The refund receipt: what was given back, and how. */
export function returnPdf(r: Return, sale: Sale | undefined, n: Names,
  say: Say, lang: "en" | "ar"): PdfDoc {
  const line = (id: string) => sale?.lines.find((l) => l.id === id);
  return {
    kind: "report", title: say("rf.pdfTitle", { no: r.number }),
    subtitle: say("rc.demo"), reference: r.number,
    ...(lang === "ar" ? { lang } : {}),
    meta: [[say("rc.number"), r.number],
      [say("rf.of"), sale?.number ?? "-"], [say("rc.shift"), n.shift],
      [say("rc.cashier"), n.cashier], [say("rc.date"), n.day(r.date)]],
    sections: [
      { table: { columns: [say("rc.item"), say("rc.qty"), say("t.net"),
        say("t.vat")], rows: r.lines.map((l) => {
        const x = line(l.lineId);
        return [x === undefined ? "-" : lang === "ar" && x.nameAr !== ""
          ? x.nameAr : x.name, l.qty, f(l.net), f(l.vat)];
      }), money: [2, 3] } },
      { kvs: [[say("t.net"), f(r.net)], [say("t.vat"), f(r.vat)],
        [say("rf.total"), f(r.total)]] },
      { heading: say("rf.refunds"), kvs: r.refunds.map((x) =>
        [x.method === "cash" ? say("pay.cash") : say("rc.cardLine",
          { ref: x.ref }), f(x.amount)]) },
      { paragraphs: [`${say("rf.reason")}: ${r.reason}`,
        say("rc.demoNote")] },
    ],
  };
}
