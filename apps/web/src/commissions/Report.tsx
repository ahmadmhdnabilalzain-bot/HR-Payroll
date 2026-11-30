import { fils } from "@payroll/engine";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { ReportPage } from "../ui/templates";
import { NotPayroll } from "./NotPayroll";
import type { Cell } from "../ui/templates";
import { AGENT_MONTH_TEXT, AGENT_NOT_MODELLED, statements, windowDays }
  from "./source";

/**
 * The month by line of business: premium collected, commission earned
 * and commission given back on cancelled policies, each line and the
 * total. The rows are the same figures as the statements, summed.
 */
const LINES = [["motor", "swMisc.comLineMotor"],
  ["medical", "swMisc.comLineMedical"],
  ["property", "swMisc.comLineProperty"],
  ["travel", "swMisc.comLineTravel"]] as const;

export function Report() {
  const { state } = useDemo();
  const { t } = useLocale();
  const all = statements(windowDays(state));
  const rows: Cell[][] = LINES.map(([id, label]) => {
    const lines = all.flatMap((s) => s.lines.filter((l) => l.line === id));
    const back = all.flatMap((s) => s.clawbacks.filter((c) =>
      c.line === id));
    return [t(label),
      { fils: fils(lines.reduce((n, l) => n + l.premium, 0n)) },
      { fils: fils(lines.reduce((n, l) => n + l.commission, 0n)) },
      { fils: fils(back.reduce((n, c) => n + c.amount, 0n)) }];
  });
  const sum = (i: 1 | 2 | 3): Cell => ({ fils: fils(rows.reduce((n, r) => {
    const c = r[i];
    return n + (typeof c === "object" ? c.fils : 0n);
  }, 0n)) });
  return (
    <ReportPage title={t("swMisc.comReportTitle")}
      period={AGENT_MONTH_TEXT}
      columns={[{ label: t("swMisc.comColLine") },
        { label: t("swMisc.comColPremium"), end: true },
        { label: t("swMisc.comColCommission"), end: true },
        { label: t("swMisc.comColGivenBack"), end: true }]}
      meta={<NotPayroll />}
      rows={rows} total={[t("swMisc.comTotal"), sum(1), sum(2), sum(3)]}
      note={`Sample plan and sample figures. ${AGENT_NOT_MODELLED}`}
      csvName="agent-broker-commission-2026-10"
      crumbs={[{ label: t("swMisc.comTitle"),
        href: "#/commissions/statements" }]} />
  );
}
