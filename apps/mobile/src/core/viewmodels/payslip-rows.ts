import { formatFilsText, maskAmount } from "../money";
import type { Locale, PayslipDetail, PayslipLine } from "../views";

export interface PayslipRow {
  id: string;
  label: string;
  kind: PayslipLine["kind"];
  /** The amount as text, masked when hidden. */
  amount: string;
  masked: boolean;
  /** Fils for the Money component: a deduction is negative. */
  signedFils: string;
}

/** One numbered step of "Why this number". */
export interface PayslipStep {
  /** 1-based position in the explanation. */
  n: number;
  lineId: string;
  title: string;
  /** The explanation, or null when amounts are hidden. */
  text: string | null;
  /** The source note, or null when hidden or there is none. */
  source: string | null;
}

/** A payslip month: the year as digits and the month, 1 to 12. */
export interface PayslipPeriod {
  year: string;
  month: number;
}

export interface PayslipRows {
  id: string;
  employer: string;
  /** The raw month, e.g. "2026-10". */
  month: string;
  period: PayslipPeriod | null;
  net: string;
  netFils: string;
  rows: PayslipRow[];
  earnings: PayslipRow[];
  deductions: PayslipRow[];
  totals: PayslipRow[];
  explainLineIds: string[];
  steps: PayslipStep[];
}

const MONTH = /^(\d{4})-(0[1-9]|1[0-2])$/;

/** "2026-10" as a period; null for anything that is not a month. */
export function periodOf(month: string): PayslipPeriod | null {
  const m = MONTH.exec(month);
  if (m === null) return null;
  return { year: m[1] ?? "", month: Number(m[2] ?? "") };
}

/** "October 2026" from "2026-10"; the raw text when it is not a month. */
export function periodText(
  month: string,
  monthName: (n: number) => string,
): string {
  const p = periodOf(month);
  return p === null ? month : `${monthName(p.month)} ${p.year}`;
}

/** A deduction is shown with a minus; zero stays plain. */
function signedFilsOf(line: PayslipLine): string {
  const zero = /^0+$/.test(line.fils);
  return line.kind === "deduction" && !zero
    ? `-${line.fils.replace(/^-/, "")}` : line.fils;
}

export function payslipRows(
  detail: PayslipDetail,
  locale: Locale,
  hide: boolean,
): PayslipRows {
  const show = (text: string) => (hide ? maskAmount(locale) : text);
  const rows: PayslipRow[] = detail.lines.map((l) => {
    const signedFils = signedFilsOf(l);
    return {
      id: l.id,
      label: l.label[locale],
      kind: l.kind,
      amount: show(formatFilsText(signedFils, locale)),
      masked: hide,
      signedFils,
    };
  });
  return {
    id: detail.id,
    employer: detail.employer[locale],
    month: detail.month,
    period: periodOf(detail.month),
    net: show(formatFilsText(detail.netFils, locale)),
    netFils: detail.netFils,
    rows,
    earnings: rows.filter((r) => r.kind === "earning"),
    deductions: rows.filter((r) => r.kind === "deduction"),
    totals: rows.filter((r) => r.kind === "total"),
    explainLineIds: detail.explain.map((e) => e.lineId),
    steps: detail.explain.map((e, i) => ({
      n: i + 1,
      lineId: e.lineId,
      title: e.title[locale],
      text: hide ? null : e.text[locale],
      source: hide ? null : e.source,
    })),
  };
}
