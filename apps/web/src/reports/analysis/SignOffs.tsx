import { useDemo } from "../../demo/state";
import { amountsHidden } from "../../ui/mask";
import { useExtras } from "../../demo/data/payroll-extras-load";
import type { SignOffRow } from "../../demo/data/payroll-extras-types";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { ReportPage } from "../../ui/templates";

/**
 * X32: who signed off what, and when, from the audit trail, then what
 * still waits. A decision made in this visit shows with the checker's
 * name and the demo's date.
 */
export function SignOffs() {
  const x = useExtras();
  const { data, state } = useDemo();
  const { lang, t } = useLocale();
  const today = formatDate(data.payCalendar().asOf, lang);
  const live = (r: SignOffRow): SignOffRow => {
    const v = r.inboxId === null ? undefined : state.decided[r.inboxId];
    if (v === undefined) return r;
    return { ...r, outcome: v === "approve" ? "signed-off" : "declined",
      outcomeText: v === "approve" ? t("swReports.soSignedOffVisit")
        : t("swReports.soDeclinedVisit"), decidedOn: today,
      tookText: t("swReports.soSameDay") };
  };
  const rows = x.signOffs.map(live);
  const waiting = rows.filter((r) => r.outcome === "waiting").length;
  return (
    <ReportPage title={t("swReports.soTitle")}
      period={t("swReports.soPeriod")}
      figure={{ label: t("swReports.soFigure"), value: String(waiting) }}
      columns={[{ label: t("swReports.soColItem") },
        { label: t("swReports.soColKind") },
        { label: t("swReports.soColAskedBy") },
        { label: t("swReports.soColAsked") },
        { label: t("swReports.soColDecidedBy") },
        { label: t("swReports.soColDecided") },
        { label: t("swReports.soColOutcome") },
        { label: t("swReports.soColTook") }]}
      rows={rows.map((r) => [amountsHidden(state) ? r.subject.replace(
        /AED [\d,.]+/g, "AED ••••••") : r.subject, r.kindText, r.askedBy,
        r.askedOn, r.outcome === "waiting"
          ? t("swReports.soWaitingFor", { decider: r.decider })
          : r.decider, r.decidedOn, r.outcomeText, r.tookText])}
      csvName="sign-off-report-2026.csv"
      note={t("swReports.soNote")} />
  );
}
