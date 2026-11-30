import { fils } from "@payroll/engine";
import { formatDate } from "../i18n/format";
import type { Lang } from "../i18n/types";
import { accountLabel } from "../payables/chart";
import { fmtTrn } from "../payables/util";
import type { PdfCell, PdfDoc, PdfSigner } from "../pdf/types";
import { lineAmountsOf, orderAmounts } from "./derive";
import type { Order } from "./model";
import { qtyText } from "./po-util";
import { AR_PO, EN_PO } from "./words-po";

type Key = keyof typeof EN_PO;

/** What the file needs besides the order: all read from the screen. */
export interface OrderPdfCtx {
  lang: Lang;
  /** Payables' master row, or null when it is not known. */
  supplier: { name: string; nameAr: string; address: string;
    trn: string } | null;
  /** A person's name in the file's language. */
  who: (id: string) => string;
  /** The cost centre's name. */
  centre: string;
  /** The demo clock (ISO): the file's date, never the machine clock. */
  today: string;
}

const money = (n: number): PdfCell => ({ fils: fils(BigInt(n)) });

/**
 * A purchase order as a PDF on the company letterhead (pdf/letterhead:
 * the tenant's name, address and foot): number and version, the
 * supplier's name, address and TRN from Payables' master, the lines,
 * the totals, the terms and the signatures (names and dates). Plain
 * data, built the same way every time: no clock, no random; the
 * screen's rows are the file's rows.
 */
export function orderPdf(o: Order, c: OrderPdfCtx): PdfDoc {
  const table: Record<Key, string> = c.lang === "ar" ? AR_PO : EN_PO;
  const say = (k: Key, v: Record<string, string | number> = {}): string =>
    table[k].replace(/\{(\w+)\}/g, (m, x: string) =>
      v[x] === undefined ? m : String(v[x]));
  const day = (iso: string): string => iso === "" ? "-"
    : formatDate(iso, c.lang);
  const sup = c.supplier;
  const supName = sup === null ? "-" : c.lang === "ar" &&
    sup.nameAr !== "" ? sup.nameAr : sup.name;
  const amounts = orderAmounts(o);
  const signed = o.state === "signed-off" || o.state === "sent" ||
    o.state === "closed";
  const signers: PdfSigner[] = o.signs.filter((x) =>
    x.verdict === "sign-off").map((x) => ({ name: c.who(x.by),
    role: say(`po.role.${x.role}`), signedOn: x.on }));
  const rows: PdfCell[][] = o.lines.map((l, i) => {
    const a = lineAmountsOf(o, l);
    return [String(i + 1), l.description, accountLabel(l.account, c.lang),
      qtyText(l.qtyMilli), money(l.unitFils), l.taxCode, money(a.net),
      money(a.vat)];
  });
  return {
    kind: "statement",
    title: say("po.pdf.title"),
    subtitle: say("po.pdf.sub", { n: o.number, v: o.version }),
    reference: `${o.number}-v${o.version}`,
    ...(c.lang === "ar" ? { lang: "ar" as const } : {}),
    generatedOn: c.today,
    to: sup === null ? [supName] : [supName, ...(sup.address === "" ? []
      : [sup.address]), ...(sup.trn === "" ? []
      : [say("po.pdf.trnIs", { t: fmtTrn(sup.trn) })])],
    meta: [[say("po.pdf.number"), o.number],
      [say("po.pdf.version"), String(o.version)],
      [say("po.pdf.date"), day(o.on)],
      [say("po.pdf.centre"), c.centre]],
    sections: [
      { heading: say("po.pdf.lines"), table: {
        columns: [say("po.pdf.no"), say("po.pdf.desc"),
          say("po.pdf.account"), say("po.pdf.qty"), say("po.pdf.unit"),
          say("po.pdf.tax"), say("po.pdf.net"), say("po.pdf.vat")],
        rows, align: ["start", "start", "start", "end", "end", "start",
          "end", "end"], money: [4, 6, 7] } },
      { heading: say("po.pdf.totals"), kvs: [
        [say("po.pdf.net"), money(amounts.net)],
        [say("po.pdf.vat"), money(amounts.vat)],
        [say("po.pdf.gross"), money(amounts.gross)]] },
      { heading: say("po.pdf.terms"), kvs: [
        [say("po.pdf.payDays"), say("po.pdf.payDaysText",
          { n: o.terms.payDays })],
        [say("po.pdf.delivery"), day(o.terms.deliveryDate)],
        [say("po.pdf.deliverTo"), o.terms.deliverTo === "" ? "-"
          : o.terms.deliverTo]],
      paragraphs: [...(o.terms.notes === "" ? [] : [o.terms.notes]),
        say("po.pdf.quote", { n: o.number }),
        ...(signed ? [] : [say("po.pdf.draft")])] },
    ],
    ...(signers.length === 0 ? {} : { signers }),
    landscape: true,
  };
}
