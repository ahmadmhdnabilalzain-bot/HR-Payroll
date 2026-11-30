import { fils } from "@payroll/engine";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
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
  const office = state.role === "hr" || state.role === "gm";
  const rows = itRows(data, state);
  const avg = (n: number | null): string => n === null ? "none yet"
    : `${n.toFixed(1)} days`;
  return (
    <div className={`${s.page} ${s.frame}`}>
      <PageHead title="IT requests report"
        state={{ word: `${rows.length} ${rows.length === 1 ? "request"
          : "requests"}` }}
        back={{ label: "IT requests", href: hrefOf("it") }}
        lede={"By type and status, how long delivery takes against its " +
          "target, the stock, and how many manual steps the flow saves."}
        actions={<DownloadPdf filename="it-requests-report"
          doc={() => reportPdf(data, state, office)} />} />
      <div className={s.actions}>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => exportTable("it-requests-report", reportRows(
            data, state, office && !amountsHidden(state)))}>
          Download CSV</button>
      </div>
      <section className={s.form} aria-labelledby="itr-type">
        <h2 id="itr-type" className={s.sectionTitle}>By type</h2>
        <table className={s.table}>
          <thead><tr><th>Request</th><th>Requests</th><th>Open</th>
            <th>Delivered</th><th>Declined</th><th>Turnaround</th>
            <th>Target</th></tr></thead>
          <tbody>
            {byType(data, state).map((t) => (
              <tr key={t.type}><td>{t.label}</td><td>{t.total}</td>
                <td>{t.open}</td><td>{t.delivered}</td><td>{t.declined}</td>
                <td>{avg(t.days)}</td><td>{t.target} working days</td></tr>
            ))}
          </tbody>
        </table>
      </section>
      <section className={s.form} aria-labelledby="itr-status">
        <h2 id="itr-status" className={s.sectionTitle}>By status</h2>
        <ul className={s.mine}>
          {byStatus(data, state).map((x) => (
            <li key={x.view} className={s.mineRow}>
              <span>{STATUS_TEXT[x.view]}</span><span>{x.n}</span></li>))}
        </ul>
        {office && (
          <p className={s.muted}>Committed to equipment:{" "}
            <Money value={fils(committed(rows))} size="sm" /></p>)}
      </section>
      <section className={s.form} aria-labelledby="itr-stock">
        <h2 id="itr-stock" className={s.sectionTitle}>Stock</h2>
        <table className={s.table}>
          <thead><tr><th>Item</th><th>In stock</th><th>Reserved</th>
            <th>Reorder level</th><th>Status</th></tr></thead>
          <tbody>
            {stockRows(data, state).map((x) => (
              <tr key={x.itemId}><td>{x.name}</td><td>{x.inStock}</td>
                <td>{x.reserved}</td><td>{x.reorderLevel}</td>
                <td>{x.low ? "Reorder" : "Enough"}</td></tr>))}
          </tbody>
        </table>
      </section>
      <section className={s.form} aria-labelledby="itr-manual">
        <h2 id="itr-manual" className={s.sectionTitle}>
          Manual steps before and after</h2>
        <p>Before: {STEPS_BEFORE.length} manual steps. After:{" "}
          {STEPS_AFTER.length}. The system does {DONE_FOR_YOU.length}{" "}
          things for you; {autoSteps(data, state)} automatic records so
          far in this session.</p>
        <div className={s.split}>
          <div><h3 className={s.sectionTitle}>Before</h3>
            <ol>{STEPS_BEFORE.map((x) => <li key={x}>{x}</li>)}</ol></div>
          <div><h3 className={s.sectionTitle}>After</h3>
            <ol>{STEPS_AFTER.map((x) => <li key={x}>{x}</li>)}</ol>
            <h3 className={s.sectionTitle}>Done for you</h3>
            <ul>{DONE_FOR_YOU.map((x) => <li key={x}>{x}</li>)}</ul></div>
        </div>
        <p className={s.muted}>The old count is a demo assumption from
          an email-and-spreadsheet process, not a measurement.</p>
      </section>
      <PageFoot />
    </div>
  );
}
