import { useState } from "react";
import type { PdfDoc } from "../pdf";
import type { DemoData } from "../demo/data/types";
import { DownloadDoc } from "../ui/DownloadDoc";
import b from "../ui/button.module.css";
import { PageHead } from "../ui/templates";
import { HireCostLinks } from "../hirecost/Links";
import { analyticsOf, percent, type Analytics } from "./analytics";
import { settingOf } from "./log";
import { Scroll } from "./Scroll";
import { hubHref } from "./nav";
import { useRec } from "./useRec";
import s from "./recruiting.module.css";
import { TheEmployer, theEmployer } from "../tenant/say";

const ALL_NOTE = "Counts of what people recorded in the app. Time to hire " +
  "runs from the application to the day the offer was accepted. A stage's " +
  "conversion counts people who reached it, including those who left " +
  "later. Nothing here ranks or rejects anyone.";

/** The report as a document: the same rows for PDF, CSV and Excel. */
export function reportDoc(d: DemoData, a: Analytics): PdfDoc {
  return { kind: "report", title: "Recruiting report",
    subtitle: `As of ${d.hiring.dateText(d.hiring.asOf)}`,
    sections: [
      { heading: "Headline", kvs: [["Candidates in the pipeline", a.open],
        ["Average days from application to accepted offer", a.avgDays ??
          "none yet"], ["Offers given", a.offers.made],
        ["Offer acceptance, percent", a.offers.rate ?? "none yet"]] },
      { heading: "Stage conversion", table: { columns: ["Stage",
        "People who reached it", "Percent of the stage before"],
        rows: a.funnel.map((f) => [f.label, f.reached, f.ofPrev ?? ""]) } },
      { heading: "Source effectiveness", table: { columns: ["Source",
        "Candidates", "Interviewed", "Reached an offer", "Accepted"],
        rows: a.sources.map((x) => [x.source, x.candidates,
          x.interviewed, x.offers, x.hired]) } },
      { heading: "Time in stage", table: { columns: ["Stage",
        "People now", "Average days", "Over the target"], rows:
        a.stageAges.map((x) => [x.label, x.n, x.avgDays ?? "", x.overTarget
        ]) } },
      { heading: "Emiratisation", kvs: [["UAE nationals", a.emiratisation.uae],
        ["Headcount", a.emiratisation.headcount], ["Share, percent",
          a.emiratisation.shareBps / 100],
        [`${TheEmployer()}'s target, percent`,
          a.emiratisation.targetBps / 100], ["UAE nationals short of the " +
          "target at today's headcount", a.emiratisation.short],
        ["UAE national candidates in the pipeline", a.emiratisation
          .pipeline]],
      paragraphs: [d.recruiting.emiratisationNote] }] };
}

/** Recruiting analytics, settings HR owns, and the report downloads. */
export function Reports() {
  const rec = useRec();
  const { data, state } = rec;
  const a = analyticsOf(data, state);
  const em = a.emiratisation;
  const hr = state.role === "hr";
  return (
    <section className={s.page} aria-labelledby="rep-h">
      <PageHead id="rep-h" title="Recruiting reports"
        lede="Time to hire, stage conversion, sources, Emiratisation and
          offers."
        back={{ label: "Recruiting", href: hubHref() }}
        actions={<DownloadDoc doc={() => reportDoc(data, a)}
          filename="recruiting-report" />} />
      <p className={s.note}>{ALL_NOTE}</p>
      <div className={s.kpis}>
        <div className={s.kpi}><span className={s.kpiNum}>{a.avgDays ===
          null ? "none yet" : `${a.avgDays} days`}</span>Average time to
          hire ({a.hires.length} hire{a.hires.length === 1 ? "" : "s"})
        </div>
        <div className={s.kpi}><span className={s.kpiNum}>{a.offers.rate
          === null ? "none yet" : `${a.offers.rate}%`}</span>Offers
          accepted, of those answered</div>
        <div className={s.kpi}><span className={s.kpiNum}>{a.open}</span>
          Candidates in the pipeline</div>
        <div className={s.kpi}><span className={s.kpiNum}>{a.offers
          .waiting}</span>Offers waiting for sign-off</div>
      </div>
      <div className={s.group}>
        <h2 className={s.h3}>Stage conversion</h2>
        <Scroll label="Stage conversion table"><table className={s.table}>
          <caption className="visually-hidden">Stage conversion</caption>
          <thead><tr><th scope="col">Stage</th><th scope="col"
            className={s.num}>Reached</th><th scope="col"
            className={s.num}>Of the stage before</th><th scope="col">
            <span className="visually-hidden">Share of those who applied
            </span></th></tr></thead>
          <tbody>
            {a.funnel.map((f) => (
              <tr key={f.stage}><th scope="row">{f.label}</th>
                <td className={s.num}>{f.reached}</td>
                <td className={s.num}>{f.ofPrev === null ? ""
                  : `${f.ofPrev}%`}</td>
                <td><div className={s.bar} aria-hidden="true"><span style={{
                  inlineSize: `${Math.round(f.reached * 100 /
                    Math.max(1, a.funnel[0]!.reached))}%` }} /></div></td>
              </tr>))}
          </tbody>
        </table></Scroll>
      </div>
      <div className={s.group}>
        <h2 className={s.h3}>Source effectiveness</h2>
        <Scroll label="Source effectiveness table"><table className={s.table}>
          <caption className="visually-hidden">Sources</caption>
          <thead><tr><th scope="col">Source</th><th scope="col"
            className={s.num}>Candidates</th><th scope="col"
            className={s.num}>Interviewed</th><th scope="col"
            className={s.num}>Offers</th><th scope="col"
            className={s.num}>Accepted</th></tr></thead>
          <tbody>
            {a.sources.map((x) => (
              <tr key={x.source}><th scope="row">{x.source}</th>
                <td className={s.num}>{x.candidates}</td>
                <td className={s.num}>{x.interviewed}</td>
                <td className={s.num}>{x.offers}</td>
                <td className={s.num}>{x.hired}</td></tr>))}
          </tbody>
        </table></Scroll>
      </div>
      <div className={s.group}>
        <h2 className={s.h3}>Time in stage, against the target</h2>
        <Scroll label="Time in stage table"><table className={s.table}>
          <caption className="visually-hidden">Time in stage</caption>
          <thead><tr><th scope="col">Stage</th><th scope="col"
            className={s.num}>People now</th><th scope="col"
            className={s.num}>Average days</th><th scope="col"
            className={s.num}>Over the target</th></tr></thead>
          <tbody>
            {a.stageAges.map((x) => (
              <tr key={x.stage}><th scope="row">{x.label}</th>
                <td className={s.num}>{x.n}</td>
                <td className={s.num}>{x.avgDays ?? ""}</td>
                <td className={s.num}>{x.overTarget}</td></tr>))}
          </tbody>
        </table></Scroll>
      </div>
      <div className={s.group}>
        <h2 className={s.h3}>Emiratisation</h2>
        <dl className={s.facts}>
          <dt>UAE nationals</dt><dd>{em.uae} of {em.headcount}, {percent(
            em.shareBps)}</dd>
          <dt>{TheEmployer()}'s target</dt><dd>{percent(em.targetBps)}, which is
            {" "}{em.targetCount} people at today's headcount</dd>
          <dt>Short of it</dt><dd>{em.short} UAE national{em.short === 1
            ? "" : "s"} at today's headcount</dd>
          <dt>In the pipeline</dt><dd>{em.pipeline} UAE national candidate
            {em.pipeline === 1 ? "" : "s"}; {em.accepted} accepted</dd>
        </dl>
        <p className={s.quiet}>{data.recruiting.emiratisationNote}</p>
      </div>
      {hr && <Settings />}
      <HireCostLinks />
    </section>
  );
}

function Settings() {
  const rec = useRec();
  const { data, state } = rec;
  const keep = settingOf(data, state, "keepMonths");
  const pool = settingOf(data, state, "poolMonths");
  const bps = settingOf(data, state, "emiratisationTargetBps");
  const [k, setK] = useState(String(keep));
  const [p, setP] = useState(String(pool));
  const [t, setT] = useState(String(bps / 100));
  const set = (key: "keepMonths" | "poolMonths" | "emiratisationTargetBps",
    value: number, before: number, say: string): void => {
    if (value === before || !Number.isFinite(value) || value < 0) return;
    rec.run({ kind: "setting", key, value, before }, say);
  };
  return (
    <form className={s.group} onSubmit={(e) => e.preventDefault()}
      aria-labelledby="set-h">
      <h2 id="set-h" className={s.h3}>Settings HR owns</h2>
      <p className={s.quiet}>These are {theEmployer()}'s own policy choices, not
        findings of law. Retention: the personal data law sets no fixed
        period, only that data is kept while its purpose lasts.</p>
      <div className={s.grid2}>
        <label className={s.field}>Emiratisation target, percent
          <input inputMode="decimal" value={t} onChange={(e) => setT(
            e.target.value.replace(/[^\d.]/g, ""))} /></label>
        <label className={s.field}>Keep a candidate's data, months after
          the last step
          <input inputMode="numeric" value={k} onChange={(e) => setK(
            e.target.value.replace(/\D/g, ""))} /></label>
        <label className={s.field}>Keep in the talent pool, months
          <input inputMode="numeric" value={p} onChange={(e) => setP(
            e.target.value.replace(/\D/g, ""))} /></label>
      </div>
      <div className={s.row}>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => set("emiratisationTargetBps", Math.round(Number(
            t) * 100), bps, "Emiratisation target saved.")}>Save the
          target</button>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => set("keepMonths", Number(k), keep,
            "Retention saved.")}>Save the retention</button>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => set("poolMonths", Number(p), pool,
            "Talent pool retention saved.")}>Save the pool period</button>
      </div>
    </form>
  );
}
