import { formatAed } from "@payroll/engine";
import { useMemo } from "react";
import { ExplainLink } from "../../components/explain";
import { useDemo } from "../../demo/state";
import b from "../../ui/button.module.css";
import { DownloadDoc } from "../../ui/DownloadDoc";
import { Money } from "../../ui/Money";
import { PageHead } from "../../ui/templates";
import { isOffice } from "./access";
import { equityDoc } from "./docs";
import {
  analysedCount,
  equityRows,
  gapText,
  METHOD,
  NATIONALITY_NOTE,
} from "./equity";
import { explainGap } from "./explain";
import { Closed, Strip } from "./parts";
import { Nav } from "./Nav";
import { Proposals } from "./Proposals";
import { useIntel } from "./useIntel";
import s from "./intel.module.css";

/**
 * `#/intel/equity`: before appraisals close, where like-for-like pay
 * differs across gender, nationality (as context) and tenure. HR and the
 * General manager only. No group under five is shown, no person is
 * flagged, and the cost to close a gap is a proposal, never a change.
 */
export function PayEquity() {
  const { state } = useDemo();
  const { seed, asOf, who, run, actor } = useIntel();
  const rows = useMemo(() => equityRows(seed.people, asOf),
    [seed.people, asOf]);
  const analysed = analysedCount(seed.people);
  if (!state.intel.flags["intel.pay-equity"]) return <Closed off />;
  if (!isOffice(who)) return <Closed off={false} />;
  const shown = rows.filter((r) => !r.suppressed && r.adjustedBps !== null);
  return (
    <section className={s.page} aria-labelledby="pe-h">
      <PageHead id="pe-h" title="Pay equity"
        lede={"Where pay differs for people of the same grade, tenure and " +
          "rating, before appraisals close. Aggregates only: no one is " +
          "named and nothing in pay changes."}
        actions={<DownloadDoc doc={() => equityDoc(rows, analysed, asOf)}
          filename="pay-equity" />} />
      <Nav current="equity" />
      <Strip items={[["People analysed", analysed],
        ["Comparisons shown", shown.length],
        ["Worth a look", shown.filter((r) => r.highlight).length],
        ["Hidden (small group)", rows.filter((r) => r.suppressed).length]]}
      />
      <div className={s.card}>
        <h2 className={s.cardTitle}>How this is worked out</h2>
        <ol>{METHOD.map((m) => <li key={m}>{m}</li>)}</ol>
      </div>
      <div className={s.tableWrap}>
        <table className={s.table}>
          <caption className="visually-hidden">Comparisons</caption>
          <thead><tr><th scope="col">Comparison</th>
            <th scope="col" className={s.num}>Raw gap</th>
            <th scope="col" className={s.num}>Unexplained gap</th>
            <th scope="col" className={s.num}>Explained</th>
            <th scope="col" className={s.num}>Cost to close, a month</th>
            <th scope="col"><span className="visually-hidden">Action
            </span></th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>{r.group} against {r.versus.toLowerCase()}
                  <p className={s.muted}>{r.label}{r.context
                    ? ". Context only." : ""}</p></td>
                {r.suppressed || r.adjustedBps === null ? (
                  <td colSpan={4}>{r.reason}</td>) : (<>
                  <td className={s.num}>{gapText(r.rawBps ?? 0)}</td>
                  <td className={s.num}><ExplainLink explanation={
                    explainGap(r, analysed)}>{gapText(r.adjustedBps)}
                  </ExplainLink>{r.highlight && <span className={`${s.mark} ${
                    s.markStrong} ${s.after}`}>Worth a look</span>}</td>
                  <td className={s.num}>{gapText(r.explainedBps ?? 0)}</td>
                  <td className={s.num}>{r.costMonthly === null ? ""
                    : <Money value={r.costMonthly} size="sm" />}</td></>)}
                <td>{r.costMonthly !== null && who.role === "hr" && (
                  <button type="button" className={`${b.btn} ${b.secondary}`}
                    onClick={() => run({ op: "proposal",
                      kind: "pay-equity", by: actor, on: asOf,
                      title: `Close the ${r.group.toLowerCase()} gap`,
                      summary: `Unexplained gap ${gapText(
                        r.adjustedBps ?? 0)}; ${formatAed(r.costMonthly!)} ` +
                        "a month to close, a proposal.",
                      monthlyFils: r.costMonthly! },
                    "Saved as a proposal for the General manager.")}>
                    Save as proposal</button>)}</td>
              </tr>))}
          </tbody>
        </table>
      </div>
      <p className={s.note}>{NATIONALITY_NOTE}</p>
      <Proposals kind="pay-equity" />
    </section>
  );
}
