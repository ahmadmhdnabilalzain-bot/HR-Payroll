import { formatFilsText, maskAmount } from "../money";
import type { Locale, PayslipDetail, PayslipLine } from "../views";

export interface PayslipRow {
  id: string;
  label: string;
  kind: PayslipLine["kind"];
  amount: string;
  masked: boolean;
}

export interface PayslipRows {
  id: string;
  month: string;
  net: string;
  rows: PayslipRow[];
  explainLineIds: string[];
}

function amountOf(line: PayslipLine, locale: Locale): string {
  const zero = /^0+$/.test(line.fils);
  const signed = line.kind === "deduction" && !zero
    ? `-${line.fils.replace(/^-/, "")}` : line.fils;
  return formatFilsText(signed, locale);
}

export function payslipRows(
  detail: PayslipDetail,
  locale: Locale,
  hide: boolean,
): PayslipRows {
  const show = (text: string) => (hide ? maskAmount(locale) : text);
  return {
    id: detail.id,
    month: detail.month,
    net: show(formatFilsText(detail.netFils, locale)),
    rows: detail.lines.map((l) => ({
      id: l.id,
      label: l.label[locale],
      kind: l.kind,
      amount: show(amountOf(l, locale)),
      masked: hide,
    })),
    explainLineIds: detail.explain.map((e) => e.lineId),
  };
}
