import { useState } from "react";
import type { PdfDoc } from "../pdf";
import type { DemoData } from "../demo/data/types";
import { useLocale } from "../i18n/LocaleProvider";
import type { T } from "../i18n/t";
import { DownloadDoc } from "../ui/DownloadDoc";
import b from "../ui/button.module.css";
import { Card, SectionHeader } from "../ui/kit";
import { PageHead } from "../ui/templates";
import { HireCostLinks } from "../hirecost/Links";
import { analyticsOf, percent, type Analytics } from "./analytics";
import { settingOf } from "./log";
import { Scroll } from "./Scroll";
import { hubHref } from "./nav";
import { useRec } from "./useRec";
import s from "./recruiting.module.css";
import rp from "./reports-pool.module.css";
import { TheEmployer, theEmployer } from "../tenant/say";

/** The report as a document: the same rows for PDF, CSV and Excel. */
export function reportDoc(d: DemoData, a: Analytics, t: T): PdfDoc {
  const none = t("swRecruiting.repNoneYet");
  return { kind: "report", title: t("swRecruiting.repDocTitle"),
    subtitle: t("swRecruiting.repDocAsOf",
      { date: d.hiring.dateText(d.hiring.asOf) }),
    sections: [
      { heading: t("swRecruiting.repHeadline"),
        kvs: [[t("swRecruiting.hubInPipeline"), a.open],
          [t("swRecruiting.repDocAvgDays"), a.avgDays ?? none],
          [t("swRecruiting.repDocOffersGiven"), a.offers.made],
          [t("swRecruiting.repDocAcceptRate"), a.offers.rate ?? none]] },
      { heading: t("swRecruiting.repConvTitle"), table: { columns: [
        t("swRecruiting.repColStage"), t("swRecruiting.repDocReached"),
        t("swRecruiting.repDocOfPrev")],
        rows: a.funnel.map((f) => [f.label, f.reached, f.ofPrev ?? ""]) } },
      { heading: t("swRecruiting.repSrcTitle"), table: { columns: [
        t("swRecruiting.repColSource"), t("swRecruiting.repColCandidates"),
        t("swRecruiting.repColInterviewed"),
        t("swRecruiting.repDocReachedOffer"),
        t("swRecruiting.repColAccepted")],
        rows: a.sources.map((x) => [x.source, x.candidates,
          x.interviewed, x.offers, x.hired]) } },
      { heading: t("swRecruiting.repTimeTitle"), table: { columns: [
        t("swRecruiting.repColStage"), t("swRecruiting.repColPeopleNow"),
        t("swRecruiting.repColAvgDays"),
        t("swRecruiting.repColOverTarget")], rows:
        a.stageAges.map((x) => [x.label, x.n, x.avgDays ?? "", x.overTarget
        ]) } },
      { heading: t("swRecruiting.repEmTitle"),
        kvs: [[t("swRecruiting.repUaeNationals"), a.emiratisation.uae],
          [t("swRecruiting.repDocHeadcount"), a.emiratisation.headcount],
          [t("swRecruiting.repDocShare"), a.emiratisation.shareBps / 100],
          [t("swRecruiting.repDocTarget", { employer: TheEmployer() }),
            a.emiratisation.targetBps / 100],
          [t("swRecruiting.repDocShort"), a.emiratisation.short],
          [t("swRecruiting.repDocPipelineUae"),
            a.emiratisation.pipeline]],
      paragraphs: [d.recruiting.emiratisationNote] }] };
}

/** Recruiting analytics, settings HR owns, and the report downloads. */
export function Reports() {
  const { t } = useLocale();
  const rec = useRec();
  const { data, state } = rec;
  const a = analyticsOf(data, state);
  const em = a.emiratisation;
  const hr = state.role === "hr";
  return (
    <section className={s.page} aria-labelledby="rep-h">
      <PageHead id="rep-h" title={t("swRecruiting.repTitle")}
        lede={t("swRecruiting.repLede")}
        back={{ label: t("swRecruiting.listBack"), href: hubHref() }}
        actions={<DownloadDoc doc={() => reportDoc(data, a, t)}
          filename="recruiting-report" />} />
      <p className={s.note}>{t("swRecruiting.repAllNote")}</p>
      <div className={s.kpis}>
        <Card pad="md" informational><div className={rp.figure}>
          <span className={s.kpiNum}>{a.avgDays === null
            ? t("swRecruiting.repNoneYet") : t(
              "swRecruiting.repDaysValue", { n: a.avgDays })}</span>{t(
            "swRecruiting.repAvgHire", { count: a.hires.length })}
        </div></Card>
        <Card pad="md" informational><div className={rp.figure}>
          <span className={s.kpiNum}>{a.offers.rate === null
            ? t("swRecruiting.repNoneYet") : `${a.offers.rate}%`}</span>
          {t("swRecruiting.repOffersAccepted")}
        </div></Card>
        <Card pad="md" informational><div className={rp.figure}>
          <span className={s.kpiNum}>{a.open}</span>
          {t("swRecruiting.hubInPipeline")}
        </div></Card>
        <Card pad="md" informational><div className={rp.figure}>
          <span className={s.kpiNum}>{a.offers.waiting}</span>
          {t("swRecruiting.repOffersWaiting")}
        </div></Card>
      </div>
      <Card as="section" labelledBy="rep-conv" pad="md">
        <SectionHeader id="rep-conv" title={t("swRecruiting.repConvTitle")} />
        <Scroll label={t("swRecruiting.repConvTable")}><table
          className={s.table}>
          <caption className="visually-hidden">{t(
            "swRecruiting.repConvTitle")}</caption>
          <thead><tr><th scope="col">{t("swRecruiting.repColStage")}</th>
            <th scope="col" className={s.num}>{t(
              "swRecruiting.repColReached")}</th><th scope="col"
            className={s.num}>{t("swRecruiting.repColOfPrev")}</th>
            <th scope="col"><span className="visually-hidden">{t(
              "swRecruiting.repColShare")}</span></th></tr></thead>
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
      </Card>
      <Card as="section" labelledBy="rep-src" pad="md">
        <SectionHeader id="rep-src" title={t("swRecruiting.repSrcTitle")} />
        <Scroll label={t("swRecruiting.repSrcTable")}><table
          className={s.table}>
          <caption className="visually-hidden">{t(
            "swRecruiting.repSrcCaption")}</caption>
          <thead><tr><th scope="col">{t("swRecruiting.repColSource")}</th>
            <th scope="col" className={s.num}>{t(
              "swRecruiting.repColCandidates")}</th><th scope="col"
            className={s.num}>{t("swRecruiting.repColInterviewed")}</th>
            <th scope="col" className={s.num}>{t(
              "swRecruiting.repColOffers")}</th><th scope="col"
            className={s.num}>{t("swRecruiting.repColAccepted")}</th></tr>
          </thead>
          <tbody>
            {a.sources.map((x) => (
              <tr key={x.source}><th scope="row">{x.source}</th>
                <td className={s.num}>{x.candidates}</td>
                <td className={s.num}>{x.interviewed}</td>
                <td className={s.num}>{x.offers}</td>
                <td className={s.num}>{x.hired}</td></tr>))}
          </tbody>
        </table></Scroll>
      </Card>
      <Card as="section" labelledBy="rep-time" pad="md">
        <SectionHeader id="rep-time"
          title={t("swRecruiting.repTimeHeading")} />
        <Scroll label={t("swRecruiting.repTimeTable")}><table
          className={s.table}>
          <caption className="visually-hidden">{t(
            "swRecruiting.repTimeTitle")}</caption>
          <thead><tr><th scope="col">{t("swRecruiting.repColStage")}</th>
            <th scope="col" className={s.num}>{t(
              "swRecruiting.repColPeopleNow")}</th><th scope="col"
            className={s.num}>{t("swRecruiting.repColAvgDays")}</th>
            <th scope="col" className={s.num}>{t(
              "swRecruiting.repColOverTarget")}</th></tr></thead>
          <tbody>
            {a.stageAges.map((x) => (
              <tr key={x.stage}><th scope="row">{x.label}</th>
                <td className={s.num}>{x.n}</td>
                <td className={s.num}>{x.avgDays ?? ""}</td>
                <td className={s.num}>{x.overTarget}</td></tr>))}
          </tbody>
        </table></Scroll>
      </Card>
      <Card as="section" labelledBy="rep-em" pad="md">
        <SectionHeader id="rep-em" title={t("swRecruiting.repEmTitle")} />
        <div className={s.group}>
          <dl className={s.facts}>
            <dt>{t("swRecruiting.repUaeNationals")}</dt><dd>{t(
              "swRecruiting.repEmUae", { uae: em.uae,
                headcount: em.headcount, share: percent(em.shareBps) })}</dd>
            <dt>{t("swRecruiting.repEmTargetLabel", {
              employer: TheEmployer() })}</dt><dd>{t(
              "swRecruiting.repEmTargetValue", { share: percent(em.targetBps),
                n: em.targetCount })}</dd>
            <dt>{t("swRecruiting.repEmShortLabel")}</dt><dd>{t(
              "swRecruiting.repEmShort", { count: em.short })}</dd>
            <dt>{t("swRecruiting.repEmPipelineLabel")}</dt><dd>{t(
              "swRecruiting.repEmPipeline", { count: em.pipeline,
                accepted: em.accepted })}</dd>
          </dl>
          <p className={s.quiet}>{data.recruiting.emiratisationNote}</p>
        </div>
      </Card>
      {hr && <Settings />}
      <HireCostLinks />
    </section>
  );
}

function Settings() {
  const { t } = useLocale();
  const rec = useRec();
  const { data, state } = rec;
  const keep = settingOf(data, state, "keepMonths");
  const pool = settingOf(data, state, "poolMonths");
  const bps = settingOf(data, state, "emiratisationTargetBps");
  const [k, setK] = useState(String(keep));
  const [p, setP] = useState(String(pool));
  const [tg, setTg] = useState(String(bps / 100));
  const set = (key: "keepMonths" | "poolMonths" | "emiratisationTargetBps",
    value: number, before: number, say: string): void => {
    if (value === before || !Number.isFinite(value) || value < 0) return;
    rec.run({ kind: "setting", key, value, before }, say);
  };
  return (
    <Card as="section" labelledBy="set-h" pad="md">
      <SectionHeader id="set-h" title={t("swRecruiting.repSetTitle")} />
      <form className={s.group} onSubmit={(e) => e.preventDefault()}
        aria-labelledby="set-h">
        <p className={s.quiet}>{t("swRecruiting.repSetNote", {
          employer: theEmployer() })}</p>
        <div className={s.grid2}>
          <label className={s.field}>{t("swRecruiting.repSetTarget")}
            <input inputMode="decimal" value={tg} onChange={(e) => setTg(
              e.target.value.replace(/[^\d.]/g, ""))} /></label>
          <label className={s.field}>{t("swRecruiting.repSetKeep")}
            <input inputMode="numeric" value={k} onChange={(e) => setK(
              e.target.value.replace(/\D/g, ""))} /></label>
          <label className={s.field}>{t("swRecruiting.repSetPool")}
            <input inputMode="numeric" value={p} onChange={(e) => setP(
              e.target.value.replace(/\D/g, ""))} /></label>
        </div>
        <div className={s.row}>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => set("emiratisationTargetBps", Math.round(Number(
              tg) * 100), bps, t("swRecruiting.repSavedTarget"))}>{t(
            "swRecruiting.repSaveTarget")}</button>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => set("keepMonths", Number(k), keep,
              t("swRecruiting.repSavedKeep"))}>{t(
            "swRecruiting.repSaveKeep")}</button>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => set("poolMonths", Number(p), pool,
              t("swRecruiting.repSavedPool"))}>{t(
            "swRecruiting.repSavePool")}</button>
        </div>
      </form>
    </Card>
  );
}
