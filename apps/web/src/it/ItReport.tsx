import { fils } from "@payroll/engine";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { DownloadPdf } from "../pdf";
import b from "../ui/button.module.css";
import { amountsHidden } from "../ui/mask";
import { Money } from "../ui/Money";
import { PageFoot, PageHead } from "../ui/templates";
import { exportTable } from "./exportSeam";
import { itRows, STATUS_TEXT } from "./model";
import {
  autoSteps,
  byStatus,
  byType,
  committed,
  DONE_FOR_YOU,
  reportPdf,
  reportRows,
  STEPS_AFTER,
  STEPS_BEFORE,
} from "./report";
import { stockRows } from "./model";
import s from "../asks/asks.module.css";

/**
 * `#/reports/it-requests`: IT requests by type and status, turnaround
 * against the target, stock, and the manual steps before and after.
 * PDF with the demo letterhead (src/pdf) and a CSV. Cost is shown to HR
 * and the GM only, and Hide amounts masks it (also inside the PDF).
 */
export function ItReport() {
  const { data, state } = useDemo();
  const { t: tr } = useLocale();
  const office = state.role === "hr" || state.role === "gm";
  const rows = itRows(data, state);
  const avg = (n: number | null): string => n === null
    ? tr("swFleetIt.irpNoneYet")
    : tr("swFleetIt.irpDays", { n: n.toFixed(1) });
  return (
    <div className={`${s.page} ${s.frame}`}>
      <PageHead title={tr("swFleetIt.irpTitle")}
        state={{ word: tr("swW2C.itReqN", { count: rows.length }) }}
        back={{ label: tr("swFleetIt.itBack"), href: hrefOf("it") }}
        lede={tr("swFleetIt.irpLede")}
        actions={<DownloadPdf filename="it-requests-report"
          doc={() => reportPdf(data, state, office)} />} />
      <div className={s.actions}>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => exportTable("it-requests-report", reportRows(
            data, state, office && !amountsHidden(state)))}>
          {tr("swFleetIt.irpCsv")}</button>
      </div>
      <section className={s.form} aria-labelledby="itr-type">
        <h2 id="itr-type" className={s.sectionTitle}>
          {tr("swFleetIt.irpTypeH")}</h2>
        <table className={s.table}>
          <thead><tr><th>{tr("swFleetIt.irpColRequest")}</th>
            <th>{tr("swFleetIt.irpColRequests")}</th>
            <th>{tr("swFleetIt.irpColOpen")}</th>
            <th>{tr("swFleetIt.irpColDelivered")}</th>
            <th>{tr("swFleetIt.irpColDeclined")}</th>
            <th>{tr("swFleetIt.irpColTurnaround")}</th>
            <th>{tr("swFleetIt.irpColTarget")}</th></tr></thead>
          <tbody>
            {byType(data, state).map((t) => (
              <tr key={t.type}><td>{t.label}</td><td>{t.total}</td>
                <td>{t.open}</td><td>{t.delivered}</td><td>{t.declined}</td>
                <td>{avg(t.days)}</td><td>{tr("swFleetIt.irpWorkingDays", {
                  n: t.target })}</td></tr>
            ))}
          </tbody>
        </table>
      </section>
      <section className={s.form} aria-labelledby="itr-status">
        <h2 id="itr-status" className={s.sectionTitle}>
          {tr("swFleetIt.irpStatusH")}</h2>
        <ul className={s.mine}>
          {byStatus(data, state).map((x) => (
            <li key={x.view} className={s.mineRow}>
              <span>{STATUS_TEXT[x.view]}</span><span>{x.n}</span></li>))}
        </ul>
        {office && (
          <p className={s.muted}>{tr("swFleetIt.irpCommitted")}{" "}
            <Money value={fils(committed(rows))} size="sm" /></p>)}
      </section>
      <section className={s.form} aria-labelledby="itr-stock">
        <h2 id="itr-stock" className={s.sectionTitle}>
          {tr("swFleetIt.irpStockH")}</h2>
        <table className={s.table}>
          <thead><tr><th>{tr("swFleetIt.irpColItem")}</th>
            <th>{tr("swFleetIt.irpColInStock")}</th>
            <th>{tr("swFleetIt.irpColReserved")}</th>
            <th>{tr("swFleetIt.irpColReorder")}</th>
            <th>{tr("swFleetIt.irpColStatus")}</th></tr></thead>
          <tbody>
            {stockRows(data, state).map((x) => (
              <tr key={x.itemId}><td>{x.name}</td><td>{x.inStock}</td>
                <td>{x.reserved}</td><td>{x.reorderLevel}</td>
                <td>{tr(x.low ? "swFleetIt.irpReorder"
                  : "swFleetIt.irpEnough")}</td></tr>))}
          </tbody>
        </table>
      </section>
      <section className={s.form} aria-labelledby="itr-manual">
        <h2 id="itr-manual" className={s.sectionTitle}>
          {tr("swFleetIt.irpManualH")}</h2>
        <p>{tr("swFleetIt.irpManualP", { before: STEPS_BEFORE.length,
          after: STEPS_AFTER.length, done: DONE_FOR_YOU.length,
          auto: autoSteps(data, state) })}</p>
        <div className={s.split}>
          <div><h3 className={s.sectionTitle}>{tr("swFleetIt.irpBefore")}</h3>
            <ol>{STEPS_BEFORE.map((x) => <li key={x}>{x}</li>)}</ol></div>
          <div><h3 className={s.sectionTitle}>{tr("swFleetIt.irpAfter")}</h3>
            <ol>{STEPS_AFTER.map((x) => <li key={x}>{x}</li>)}</ol>
            <h3 className={s.sectionTitle}>{tr("swFleetIt.irpDone")}</h3>
            <ul>{DONE_FOR_YOU.map((x) => <li key={x}>{x}</li>)}</ul></div>
        </div>
        <p className={s.muted}>{tr("swFleetIt.irpDemo")}</p>
      </section>
      <PageFoot />
    </div>
  );
}
