import { fils as toFils } from "@payroll/engine";
import { quoteTotals } from "@payroll/engine/crm";
import type { CrmQuote, CrmTemplate } from "../api/contract";
import type { PdfCell, PdfDoc } from "../pdf";
import { sayIn } from "./words";
import type { World } from "./model";

/** Quantity from thousandths, up to three decimals ("1.5", "2"). */
export function qtyText(milli: number): string {
  const whole = Math.trunc(milli / 1000);
  const frac = String(milli % 1000).padStart(3, "0").replace(/0+$/, "");
  return frac === "" ? String(whole) : `${whole}.${frac}`;
}

/** Discount in basis points as a percentage text ("12.5%"). */
export function pctText(bp: number): string {
  const whole = Math.trunc(bp / 100);
  const frac = String(bp % 100).padStart(2, "0").replace(/0+$/, "");
  return `${frac === "" ? whole : `${whole}.${frac}`}%`;
}

const fils = (n: number): PdfCell => ({ fils: toFils(BigInt(n)) });

/**
 * The quotation on the tenant letterhead (the same engine as every
 * other document, English or Arabic). It shows the version in force:
 * lines, subtotal, discount, VAT once on the sum, total, the note and
 * who prepared and signed it off. No price list, no claim of any kind.
 * `who` names a person (the screen passes `crm.who`); `version` picks
 * an earlier version to print.
 */
export function quotePdf(q: CrmQuote, w: World, tpl: CrmTemplate,
  lang: "en" | "ar", who: (id: string | null) => string =
  (id) => id ?? "", version?: number): PdfDoc {
  const say = sayIn(lang);
  const v = version === undefined || version === q.current.n ? q.current
    : q.history.find((h) => h.n === version) ?? q.current;
  const t = quoteTotals(v.lines.map((l) => ({ id: l.id,
    qtyMilli: l.qtyMilli, unit: l.unit, discountBp: l.discountBp })),
  tpl.quote.vatPercent);
  const co = w.companies.find((c) => c.id === q.companyId);
  const ct = w.contacts.find((c) => c.id === q.contactId);
  const coName = co === undefined ? "" : lang === "ar" && co.nameAr !== ""
    ? co.nameAr : co.name;
  const offer = (id: string): string => {
    const o = tpl.offerTypes.find((x) => x.id === id);
    return o === undefined ? id : o.label[lang];
  };
  const rows: PdfCell[][] = v.lines.map((l, i) => {
    const r = t.lines[i]!;
    return [String(i + 1), `${offer(l.offerType)}: ${l.description}`,
      qtyText(l.qtyMilli), fils(l.unit), pctText(l.discountBp),
      fils(r.net)];
  });
  const signed = q.decidedBy !== null && q.decidedOn !== null &&
    q.state !== "declined" && q.state !== "draft" &&
    q.state !== "waiting";
  const draft = ["draft", "waiting", "declined"].includes(q.state);
  const doc: PdfDoc = {
    kind: "statement", lang, reference: q.ref,
    title: `${say("quo.pdf.title")} ${q.ref}`,
    ...(draft ? { subtitle: say("quo.pdf.draft") } : {}),
    meta: [[say("quo.pdf.ref"), q.ref],
      [say("quo.pdf.version"), String(v.n)],
      [say("quo.pdf.date"), v.on],
      [say("quo.pdf.valid"), v.validUntil],
      [say("quo.pdf.customer"), coName === "" ? "-" : coName],
      ...(ct === undefined ? [] : [[say("quo.pdf.contact"), ct.name] as
        [string, PdfCell]])],
    sections: [
      { heading: say("quo.pdf.lines"), table: {
        columns: [say("quo.pdf.no"), say("quo.pdf.desc"),
          say("quo.pdf.qty"), say("quo.pdf.unit"), say("quo.pdf.disc"),
          say("quo.pdf.net")],
        rows, align: ["start", "start", "end", "end", "end", "end"],
        money: [3, 5] } },
      { kvs: [[say("quo.subtotal"), fils(t.subtotal)],
        [say("quo.discount"), fils(t.discount)],
        [say("quo.vat", { pct: tpl.quote.vatPercent }), fils(t.vat)],
        [say("quo.total"), fils(t.total)]] },
      { heading: say("quo.pdf.terms"), paragraphs: [
        ...(v.note === "" ? [] : [v.note]),
        say("quo.pdf.validText", { day: v.validUntil }),
        say("quo.pdf.vatText", { pct: tpl.quote.vatPercent })] },
    ],
    signers: [{ name: who(v.by), role: say("quo.pdf.prepared"),
      signedOn: v.on },
    ...(signed ? [{ name: who(q.decidedBy), role: say("quo.pdf.signed"),
      signedOn: q.decidedOn! }] : [])],
  };
  return doc;
}
