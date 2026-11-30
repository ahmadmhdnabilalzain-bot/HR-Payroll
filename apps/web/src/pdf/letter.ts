import { maySeePay } from "../asks/model";
import type { LetterDoc } from "../asks/parts";
import type { DemoData } from "../demo/data/types";
import type { Role } from "../demo/state";
import { formatDate, formatMoney } from "../i18n/format";
import type { Lang } from "../i18n/types";
import { requestBodyAr, requestNameAr } from "./letterAr";
import type { PdfDoc, PdfSigner } from "./types";

/**
 * The words the letter file adds around the template's own text.
 * NEEDS NATIVE REVIEW: the Arabic is authored by Claude, checked by
 * the advisor method, not native reviewed.
 */
const WORDS: Record<Lang, { hidden: string; draft: string; employee: string;
  date: string; toSign: string; waiting: string }> = {
  en: { hidden: "not shown to you", draft: "Preview. Not an issued letter.",
    employee: "Employee", date: "Date", toSign: "To be signed by",
    waiting: "Waiting for" },
  ar: { hidden: "غير معروض لك", draft: "معاينة. ليس خطابًا صادرًا.",
    employee: "الموظف", date: "التاريخ", toSign: "بانتظار توقيع",
    waiting: "بانتظار" },
};

/**
 * A request catalogue letter (the page's LetterDoc) as an official
 * PDF: the same sentences the page draws, the requester's record in
 * the placeholders, the signer block and company stamp once every step
 * is signed off, and the letter's own verification code.
 *
 * Pay is written only where the role may see it (the person it is
 * about, HR, the GM); anyone else gets "not shown to you", like the
 * page. "Hide amounts" and the IT role mask the rest inside the file
 * (the engine does it, through <DownloadPdf> or usePdfDoc).
 */
export function letterDocPdf(data: DemoData, role: Role, d: LetterDoc,
  o: { code?: string | null; lang?: Lang } = {}): PdfDoc {
  const lang: Lang = o.lang ?? "en";
  const w = WORDS[lang];
  const r = data.signing.record(d.employeeId);
  const values = data.signing.values(r, { ...(d.choices.purpose ===
    undefined ? {} : { purpose: d.choices.purpose }),
  addressee: d.addressee }, d.on);
  const pay = maySeePay(data, role, d.employeeId);
  const salary = !d.showsPay ? "" : pay ? formatMoney(r.monthlySalary, lang)
    : w.hidden;
  // Arabic: the catalogue template's own Arabic text, when the body is
  // a catalogue template as shipped; an edited template stays as written.
  const tpl = lang !== "ar" ? undefined : data.signing.templates
    .find((x) => x.body === d.body);
  const body = tpl === undefined ? d.body : requestBodyAr(tpl) ?? d.body;
  const title = tpl === undefined ? d.name
    : requestNameAr(tpl.id) ?? d.name;
  const paragraphs = data.signing.paragraphs(body).map((para) =>
    para.map((seg) => seg.kind === "text" ? seg.text
      : seg.key === "salary" ? salary : values[seg.key]).join(""));
  const done = !d.draft && d.chain.length > 0 &&
    d.chain.every((c) => d.signed.some((m) => m.order === c.order));
  const signers: PdfSigner[] = d.signed.map((m, i) => ({ name: m.name,
    role: m.title, signedOn: m.on,
    stamp: done && i === d.signed.length - 1 }));
  const waiting = d.chain.filter((c) => !d.signed.some((m) =>
    m.order === c.order)).map((c) => `${d.draft ? w.toSign :
    w.waiting} ${c.name}, ${c.title}.`);
  return {
    kind: "letter",
    title,
    ...(d.draft ? { subtitle: w.draft } : {}),
    ...(lang === "ar" ? { lang } : {}),
    ...(d.reference === undefined ? {}
      : { reference: d.reference.split(" · ")[0]! }),
    to: [d.addressee],
    meta: [[w.employee, `${r.name} (${r.number})`],
      [w.date, formatDate(d.on, lang)]],
    sections: [{ paragraphs: [...paragraphs, ...waiting] }],
    ...(signers.length === 0 ? {} : { signers }),
    ...(o.code == null ? {} : { verification: o.code }),
  };
}
