import type { OkrUnit } from "../demo/data/okr-types";

/**
 * Words for a metric's values. Money reads "AED 215,000,000" so the
 * shared masker (Hide amounts, the IT role, PDF, CSV and Excel) can
 * find it; no other value reaches four digits.
 */

const one = (v: number): string => String(Math.round(v * 10) / 10);

const GROUPED = new Intl.NumberFormat("en-US");

export function fmtValue(unit: OkrUnit, v: number): string {
  switch (unit) {
    case "percent": return `${one(v)}%`;
    case "minutes": return `${one(v)} min`;
    case "money": return `AED ${GROUPED.format(Math.round(v))}`;
    case "count":
    case "score": return one(v);
  }
}

export interface MetricLike {
  unit: OkrUnit;
  start: number;
  target: number;
  current: number;
}

/** "52 now, from 41, target 55". */
export const metricLine = (m: MetricLike): string =>
  `${fmtValue(m.unit, m.current)} now, from ${fmtValue(m.unit, m.start)}` +
  `, target ${fmtValue(m.unit, m.target)}`;

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug",
  "Sep", "Oct", "Nov", "Dec"];

/** "27 Oct 2026". */
export const dayText = (iso: string): string =>
  `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]!} ` +
  iso.slice(0, 4);

/** "27 Oct". */
export const shortDay = (iso: string): string =>
  `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]!}`;

/** "5 days ago", "today". */
export function agoText(days: number): string {
  if (days <= 0) return "today";
  return days === 1 ? "1 day ago" : `${days} days ago`;
}

/** Words for a progress share: "62%". */
export const pctText = (share: number): string =>
  `${Math.floor(share * 100 + 1e-9)}%`;
