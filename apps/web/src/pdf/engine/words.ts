import type { PdfKind } from "../types";

/**
 * The words the file itself prints (not the document's own text): the
 * kind of document, the reference and code labels, the page line, the
 * signature line and the stamp. English is what the writer always
 * printed, to the letter; Arabic is new.
 *
 * NEEDS NATIVE REVIEW: the Arabic below is authored by Claude and
 * checked by the advisor method (glossary terms where the glossary has
 * one, the forbidden-wording scan, a blind back-translation), not
 * native reviewed. It is never to be called reviewed. Digits stay
 * Western in both languages (ledger 24u, the numeral rule).
 */
export interface FileWords {
  kind: Record<PdfKind, string>;
  reference: string;
  generated: string;
  verification: string;
  /** "Ref. RPT-..." on a letter. */
  ref: string;
  signed: string;
  page: (n: number, total: number) => string;
  hr: string;
  /** In front of the demo mark, so the Arabic page says it too. */
  demoLead: string;
}

export const WORDS: Record<"en" | "ar", FileWords> = {
  en: {
    kind: { report: "Report", letter: "Letter", payslip: "Payslip",
      statement: "Statement", list: "List" },
    reference: "Reference",
    generated: "Generated",
    verification: "Verification code",
    ref: "Ref.",
    signed: "Signed",
    page: (n, total) => `Page ${n} of ${total}`,
    hr: "HUMAN RESOURCES",
    demoLead: "",
  },
  ar: {
    kind: { report: "تقرير", letter: "خطاب", payslip: "قسيمة الراتب",
      statement: "كشف", list: "قائمة" },
    reference: "المرجع",
    generated: "تاريخ الإصدار",
    verification: "رمز التحقق",
    ref: "المرجع:",
    signed: "وُقّع بتاريخ",
    page: (n, total) => `صفحة ${n} من ${total}`,
    hr: "الموارد البشرية",
    demoLead: "بيانات تجريبية · ",
  },
};
