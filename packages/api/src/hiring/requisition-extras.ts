import type {
  RequisitionChain,
  RequisitionCreate,
  RequisitionExtrasView,
} from "@payroll/contract";
import { chainOrDefault } from "./requisition-chain";

/** The requisition columns added by migrations 2125 and 2126. */
export interface ExtrasRow {
  reason_kind: "new" | "replacement" | null;
  replaces_name: string | null;
  start_date: string | null;
  urgency: "normal" | "high" | "urgent" | null;
  time_to_fill_days: number | null;
  grade: number | null;
  job_description: string | null;
  must_have: string[];
  nice_to_have: string[];
  template_id: string | null;
  pkg_basic_fils: number | string | null;
  pkg_housing_fils: number | string | null;
  pkg_transport_fils: number | string | null;
  pkg_other_fils: number | string | null;
  years_min: number | null;
  nationality: string | null;
  reason_note: string | null;
  chain: RequisitionChain;
}

/** "1234.50" to whole fils; Money is validated as digits.dd already. */
export const filsOf = (money: string): number =>
  Number(money.replace(".", ""));

/** Whole fils to a Money string, with integer arithmetic only. */
export function moneyOf(fils: number | string): string {
  const n = Number(fils);
  return `${Math.floor(n / 100)}.${String(n % 100).padStart(2, "0")}`;
}

const isoDay = (v: unknown): string | null =>
  v === null || v === undefined ? null
    : v instanceof Date ? v.toISOString().slice(0, 10) : String(v);

/** The extras of a read; the package is for owner and hr only. */
export function extrasView(r: Partial<ExtrasRow>, showPay: boolean):
  Omit<RequisitionExtrasView, "signs" | "waitingFor" | "chain"> {
  const pkg = showPay && r.pkg_basic_fils != null
    ? { basic: moneyOf(r.pkg_basic_fils),
      housing: moneyOf(r.pkg_housing_fils ?? 0),
      transport: moneyOf(r.pkg_transport_fils ?? 0),
      other: moneyOf(r.pkg_other_fils ?? 0) } : null;
  return { reasonKind: r.reason_kind ?? null,
    replacesName: r.replaces_name ?? null, startDate: isoDay(r.start_date),
    urgency: r.urgency ?? null, timeToFillDays: r.time_to_fill_days ?? null,
    grade: r.grade ?? null, jobDescription: r.job_description ?? null,
    mustHave: r.must_have ?? [], niceToHave: r.nice_to_have ?? [],
    templateId: r.template_id ?? null, package: pkg,
    yearsMin: r.years_min ?? null,
    nationality: (r.nationality ?? null) as
      RequisitionExtrasView["nationality"],
    reasonNote: r.reason_note ?? null };
}

/** Column names and values for the insert, in a fixed order. */
export function extrasColumns(b: RequisitionCreate): {
  cols: string[]; vals: unknown[]; fields: string[];
} {
  const p = b.package;
  const pairs: [string, unknown, string][] = [
    ["reason_kind", b.reasonKind, "reasonKind"],
    ["replaces_name", b.replacesName, "replacesName"],
    ["start_date", b.startDate, "startDate"],
    ["urgency", b.urgency, "urgency"],
    ["time_to_fill_days", b.timeToFillDays, "timeToFillDays"],
    ["grade", b.grade, "grade"],
    ["job_description", b.jobDescription, "jobDescription"],
    ["must_have", b.mustHave === undefined ? undefined
      : JSON.stringify(b.mustHave), "mustHave"],
    ["nice_to_have", b.niceToHave === undefined ? undefined
      : JSON.stringify(b.niceToHave), "niceToHave"],
    ["template_id", b.templateId, "templateId"],
    ["pkg_basic_fils", p && filsOf(p.basic), "package"],
    ["pkg_housing_fils", p && filsOf(p.housing), "package"],
    ["pkg_transport_fils", p && filsOf(p.transport), "package"],
    ["pkg_other_fils", p && filsOf(p.other), "package"],
    ["years_min", b.yearsMin, "yearsMin"],
    ["nationality", b.nationality, "nationality"],
    ["reason_note", b.reasonNote, "reasonNote"],
    ["chain", b.chain === undefined ? undefined : chainOrDefault(b.chain),
      "chain"],
  ];
  const set = pairs.filter(([, v]) => v !== undefined);
  return { cols: set.map(([c]) => c), vals: set.map(([, v]) => v),
    fields: [...new Set(set.map(([, , f]) => f))] };
}
