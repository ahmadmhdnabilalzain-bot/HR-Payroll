import { TAMPER_AT } from "../../demo/audit-state";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import { ALL_AREAS } from "../../nav/areas";
import b from "../../ui/button.module.css";
import { useToast } from "../../ui/Toast";
import { ReportPage } from "../../ui/templates";
import { statusText } from "../screens/Audit";
import a from "../Audit.module.css";
import { useReportsSource } from "../load";
import { useMoreSource } from "./load";
import { itRows } from "./rows";

const where = (id: string, lang: "en" | "ar"): string =>
  ALL_AREAS.find((a) => a.id === id)?.label[lang] ?? "";

/** X24: access, connections, import and the audit chain in one table.
 * The chain row says what the last check in this session found; the
 * check is the Audit trail page's, through the shared state. */
export function ItDashboardScreen() {
  const { it } = useMoreSource();
  const { lang, t } = useLocale();
  const src = useReportsSource();
  const { state, dispatch } = useDemo();
  const toast = useToast();
  const trail = src.auditWith(state.auditAdded);
  const rows = itRows(it, state.auditCheck, trail.rows.length);
  const tone = state.auditCheck === null ? ""
    : state.auditCheck.ok ? a.ok : a.broken;
  const checks = rows.filter((r) => r.state === "check").length;
  return (
    <ReportPage title={t("swReports.itdTitle")}
      period={t("swReports.shAsOf")}
      figure={{ label: t("swReports.itdChecks"),
        value: checks === 0 ? t("swReports.shNone") : String(checks) }}
      actions={(<>
        <span className={`${a.status} ${tone}`} role="status">
          <span className={a.dot} aria-hidden="true" />
          {statusText(state.auditCheck, state.auditTampered, t)}</span>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => {
            const result = trail.verify(state.auditTampered ? TAMPER_AT
              : null);
            dispatch({ type: "audit-check", result });
            // Said aloud too: a repeat check reads the same in the line.
            toast.show(statusText(result, state.auditTampered, t));
          }}>
          {t("swReports.shCheckChain")}</button>
      </>)}
      columns={[{ label: t("swReports.shMeasure") },
        { label: t("swReports.itdColWhere") },
        { label: t("swReports.itdColState") }]}
      rows={rows.map((r) => [`${r.area}: ${r.measure}`,
        t("swReports.itdOpensIn", { text: r.text,
          where: where(r.openId, lang) }), r.stateText])}
      csvName="it-dashboard-2026-10-27.csv" note={it.note}
      framed />
  );
}
