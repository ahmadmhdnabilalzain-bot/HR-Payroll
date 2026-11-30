import type { Fils } from "@payroll/engine";
import type { DemoData } from "../demo/data/types";
import type { Lang } from "../i18n/types";
import { createT } from "../i18n/t";
import type { PdfCell, PdfDoc } from "../pdf/types";
import { shown } from "./model";
import { hintWord, lineWord, routeWord, statusWord } from "./words";
import type { SettleDoc } from "./state";

/**
 * The settlement document as a file. Every amount is an `{ fils }`
 * cell in a column marked as money, so Hide amounts and the IT role
 * mask the file by place (pdf/types.ts); no amount is ever written
 * into a heading, a paragraph or the file's name. `lang` "ar" writes
 * the file in Arabic (the engine mirrors the page and loads its fonts);
 * left out, it is English as before.
 */
export function settlementDocPdf(d: DemoData, doc: SettleDoc,
  lang: Lang = "en"): PdfDoc {
  const t = createT(lang);
  const person = d.people.person(doc.employeeId);
  const nm = (id: string) => d.people.person(id)?.name[lang] ?? id;
  const rows: PdfCell[][] = doc.lines.map((l): PdfCell[] => [
    [lineWord(t, l), hintWord(t, l.id)].filter((x) => x !== "").join(". "),
    l.basis, l.status === "note" || l.amount === null
      ? statusWord(t, l.status)
      : l.status === "computed" ? "" : statusWord(t, l.status),
    shown(l) === null ? "" : { fils: shown(l) as Fils }]);
  const sign = doc.sign;
  return {
    kind: "statement",
    ...(lang === "ar" ? { lang } : {}),
    title: t("exitdoc.pdfTitle"),
    subtitle: person?.name[lang] ?? doc.employeeId,
    reference: doc.reference,
    meta: [[t("exitdoc.pdfEmployee"), `${person?.name[lang] ?? ""} (${
      person?.number ?? ""})`],
    [t("exitdoc.pdfRoute"), routeWord(t, doc.route)],
    [t("exitdoc.pdfLastDay"), doc.lastDay],
    [t("exitdoc.pdfPayBy"), doc.payBy],
    [t("exitdoc.pdfNotice"), `${doc.noticeServedDays ?? "-"} / ${
      doc.noticeDays}`]],
    sections: [{ table: { columns: [t("exitdoc.colLine"),
      t("exitdoc.pdfBasis"), t("exitdoc.pdfStatus"),
      t("exitdoc.colAmount")], rows,
    total: [t("exitdoc.pdfTotal"), "", "", { fils: doc.total }],
    align: ["start", "start", "start", "end"], money: [3] },
    paragraphs: [t("exitdoc.pdfDraftNote"), t("exitdoc.pdfAck"),
      ...(doc.lines.some((l) => l.id === "allowance-due" ||
        l.id === "allowance-owed" || l.id === "allowance-closure-hr")
        ? [t("exitdoc.assumed", { days: doc.choices.dailyDivisor })]
        : []),
      ...(sign === null ? [t("exitdoc.pdfUnsigned")] : [])] }],
    ...(sign === null ? {} : { signers: [{
      name: sign.method === "typed" ? nm(doc.employeeId) : nm(sign.by),
      role: sign.method === "typed" ? person?.role[lang] ?? ""
        : `${t("exitdoc.recordTitle")}`,
      signedOn: sign.on }] }),
    generatedOn: doc.issuedOn,
  };
}
