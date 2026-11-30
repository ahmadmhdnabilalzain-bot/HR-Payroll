import type { Fils } from "@payroll/engine";
import { useMemo } from "react";
import type { Explanation } from "../components/explain/types";
import { useDemo } from "../demo/state";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { pensionSettingsOf } from "../pension/state";
import { tenantCompany } from "../tenant/company";
import {
  difcView,
  dewsExplanation,
  gratuityExplanation,
  gratuityOf,
  pdfKvs,
  totalOf,
  type DifcView,
} from "./model";
import { sayIn, type Say } from "./words";

/** One leaver's DIFC settlement view, ready for a screen. */
export interface DifcSettle {
  view: DifcView;
  say: Say;
  /** The gratuity to show: DIFC's when the view is "difc". */
  gratuity: Fils | null;
  /** The settlement total with the DIFC gratuity in place. */
  total: (t: Fils) => Fils;
  /** The statement PDF rows for the DIFC lines ([] unless "difc"). */
  pdfKvs: () => [string, string | { fils: Fils }][];
  gratuityWhy: Explanation | undefined;
  dewsWhy: Explanation | undefined;
}

const OFF: DifcView = { kind: "off" };

/**
 * `useDifc(employeeId)`: with DIFC employer off (the default) the view
 * is "off" and nothing changes. The leaver's input, last day and
 * mainland gratuity come from the company's own run.
 */
export function useDifc(employeeId: string): DifcSettle {
  const { state } = useDemo();
  const { lang } = useLocale();
  const on = pensionSettingsOf(state).difcEmployer;
  return useMemo(() => {
    const say = sayIn(lang);
    const c = tenantCompany();
    const s = c.payRun.settlements.find((x) => x.employeeId ===
      employeeId);
    const slip = c.payRun.payslips.find((x) => x.employeeId ===
      employeeId);
    const e = c.employees.find((x) => x.id === employeeId);
    const last = e?.leavingDate ?? null;
    const view = !on || s === undefined || slip === undefined ||
      last === null ? OFF : difcView(slip.input, last,
      s.result.gratuity, { computePension: false, difcEmployer: true });
    const who = { id: employeeId, name: lang === "ar"
      ? e?.fullNameAr ?? e?.fullName ?? employeeId
      : e?.fullName ?? employeeId };
    return { view, say,
      gratuity: s === undefined ? null : gratuityOf(view,
        s.result.gratuity),
      total: (t: Fils) => totalOf(view, t),
      pdfKvs: () => pdfKvs(view, say),
      gratuityWhy: gratuityExplanation(view, who, say,
        (iso) => formatDate(iso, lang)),
      dewsWhy: dewsExplanation(view, who, say,
        (iso) => formatDate(iso, lang)) };
  }, [on, lang, employeeId]);
}
