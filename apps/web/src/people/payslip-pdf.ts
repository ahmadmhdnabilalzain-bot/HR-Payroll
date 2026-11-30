import type { Explanation } from "../components/explain/types";
import type { PayslipView } from "../demo/data/people-types";
import type { T } from "../i18n/t";
import type { Lang } from "../i18n/types";
import { explainSections, type ExplainWords } from "../pdf/explain";
import type { PdfCell, PdfDoc, PdfSection } from "../pdf/types";
import { dayText, lineLabel } from "./words";

type Kv = [string, PdfCell];

/**
 * The three heading labels the catalogue has no keys for.
 * NEEDS NATIVE REVIEW: the Arabic is authored by Claude, checked by the
 * advisor method, not native reviewed.
 */
const LABELS: Record<Lang, { number: string; period: string;
  unpaid: string }> = {
  en: { number: "Employee no", period: "Pay period",
    unpaid: "Unpaid days" },
  ar: { number: "رقم الموظف", period: "فترة الراتب",
    unpaid: "أيام بدون أجر" },
};

/**
 * The payslip as a PDF: the same lines, totals and net the page draws
 * (PayslipView), and the net pay working under it.
 */
export function payslipPdf(p: {
  slip: PayslipView;
  name: string;
  role: string;
  number: string;
  month: string;
  paidTo: string;
  lang: Lang;
  t: T;
  /** Pension and DEWS lines (setting on only): a titled block. */
  extra?: { heading: string; kvs: Kv[] } | undefined;
  net?: { explanation: Explanation; words: ExplainWords } | undefined;
}): PdfDoc {
  const { slip, t, lang } = p;
  const earn = slip.lines.filter((l) => l.group === "earning");
  const ded = slip.lines.filter((l) => l.group === "deduction");
  const sections: PdfSection[] = [
    { heading: t("people.earnings"), kvs: [
      ...earn.map((l): Kv => [lineLabel(l, t), { fils: l.amountFils }]),
      [t("people.gross"), { fils: slip.grossFils }]] },
    { heading: t("people.deductions"), kvs: [
      ...ded.map((l): Kv => [lineLabel(l, t), { fils: l.amountFils }]),
      ...(slip.pension === null ? [] : [[t("people.pensionNote"),
        t("people.notComputed")] as Kv]),
      [t("people.totalDeductions"), { fils: slip.deductionsFils }]] },
    { heading: t("people.net"), kvs: [[t("people.net"),
      { fils: slip.netFils }], [t("people.paidTo"), p.paidTo]] },
  ];
  const notes = [slip.pension?.text[lang], slip.held === null ? undefined
    : `${t("people.held")}. ${slip.held}`].filter((x): x is string =>
    x !== undefined);
  if (p.extra !== undefined && p.extra.kvs.length > 0) {
    sections.splice(2, 0, { heading: p.extra.heading, kvs: p.extra.kvs });
  }
  if (notes.length > 0) sections.push({ paragraphs: notes });
  if (p.net !== undefined) {
    const [summary, ...rest] = explainSections(p.net.explanation,
      p.net.words, { result: false });
    sections.push({ heading: t("people.howNet"), ...summary }, ...rest);
  }
  return {
    kind: "payslip",
    title: t("people.payslipTitle", { month: p.month }),
    subtitle: `${p.name}, ${p.role}`,
    ...(lang === "ar" ? { lang } : {}),
    meta: [[LABELS[lang].number, p.number],
      [LABELS[lang].period, t("people.period", {
        from: dayText(slip.payStart, lang), to: dayText(slip.payEnd, lang) })],
    ...(slip.unpaidDays > 0 ? [[LABELS[lang].unpaid, slip.unpaidDays] as Kv]
      : [])],
    sections,
  };
}
