import { useState } from "react";
import { useLocale } from "../../i18n/LocaleProvider";
import type { MessageKey } from "../../i18n/t";
import {
  aggregateDecisions,
  type Decision,
  type DecisionResult,
  type DecisionType,
} from "./data";
import b from "../../ui/button.module.css";
import { DownloadDoc } from "../../ui/DownloadDoc";
import { Card, SectionHeader } from "../../ui/kit";
import { PageHead } from "../../ui/templates";
import { canDecisions, canRecordDecision } from "./access";
import { decisionsDoc } from "./docs";
import { css as s, dayText, Mark, NotAvailable, Notice, Strip } from "./parts";
import { useIntel, type Intel } from "./useIntel";

const TYPE: Record<DecisionType, MessageKey> = {
  hire: "swIntelPeople.decisionsTypeHire",
  promotion: "swIntelPeople.decisionsTypePromotion",
  budget: "swIntelPeople.decisionsTypeBudget" };
const RESULT: Record<DecisionResult, MessageKey> = {
  met: "swIntelPeople.decisionsResultMet",
  partly: "swIntelPeople.decisionsResultPartly",
  "not-met": "swIntelPeople.decisionsResultNotMet" };

const ROLE_OF = (i: Intel): string => i.viewer.role === "gm"
  ? "General manager" : i.viewer.role === "hr" ? "HR manager"
    : "Finance officer"; // i18n-ok: stored role label of the record

/**
 * `#/intel/decisions`: what a big decision was meant to achieve, written
 * down when it is made and checked on its review date. The learning
 * view is by decision type. It has no person, manager or team column and
 * no accuracy score: it is not a ranking of anyone.
 */
export function DecisionsPage() {
  const i = useIntel();
  const { t } = useLocale();
  if (!i.is.settings.flags.decisions || !canDecisions(i.viewer)) {
    return <NotAvailable />;
  }
  const ds = i.is.decisions;
  const agg = aggregateDecisions(ds, i.today);
  const write = canRecordDecision(i.viewer);
  const overdue = agg.reduce((n, a) => n + a.overdue, 0);
  return (
    <section className={s.page} aria-labelledby="dc-h">
      <PageHead id="dc-h" title={t("swIntelPeople.decisionsTitle")}
        state={overdue > 0
          ? { word: t("swW2A.decisionsStateOverdue", { n: overdue }),
            tone: "warning" }
          : { word: t("swW2A.stateUpToDate"), tone: "success" }}
        lede={t("swIntelPeople.decisionsLede")}
        back={{ label: t("swIntelPeople.decisionsBackPeople"),
          href: "#/s/people" }}
        actions={<DownloadDoc doc={() => decisionsDoc(ds, agg, i.today)}
          filename="decision-log" />} />
      <Strip items={[[t("swIntelPeople.decisionsStatDecisions"), ds.length],
        [t("swIntelPeople.decisionsStatReviewed"),
          ds.filter((d) => d.result !== null).length],
        [t("swIntelPeople.decisionsOverdue"), overdue]]} />
      <Card as="section" labelledBy="dc-learn" informational>
        <SectionHeader level={2} id="dc-learn"
          title={t("swIntelPeople.decisionsLearnHead")} />
        <div className={s.tableWrap}>
          <table className={s.table}>
            <caption className="visually-hidden">
              {t("swIntelPeople.decisionsCaption")}</caption>
            <thead><tr>
              <th scope="col">{t("swIntelPeople.decisionsColType")}</th>
              <th scope="col">{t("swIntelPeople.decisionsStatDecisions")}
              </th>
              <th scope="col">{t("swIntelPeople.decisionsStatReviewed")}</th>
              <th scope="col">{t("swIntelPeople.decisionsResultMet")}</th>
              <th scope="col">{t("swIntelPeople.decisionsResultPartly")}</th>
              <th scope="col">{t("swIntelPeople.decisionsResultNotMet")}</th>
              <th scope="col">{t("swIntelPeople.decisionsColOverdue")}</th>
            </tr></thead>
            <tbody>
              {agg.map((a) => (
                <tr key={a.type}><td>{t(TYPE[a.type])}</td><td>{a.total}</td>
                  <td>{a.reviewed}</td><td>{a.met}</td><td>{a.partly}</td>
                  <td>{a.notMet}</td><td>{a.overdue}</td></tr>))}
            </tbody>
          </table>
        </div>
        <Notice title={t("swIntelPeople.decisionsNoRankTitle")}>
          {t("swIntelPeople.decisionsNoRankBody")}</Notice>
      </Card>
      <Card as="section" labelledBy="dc-list" container>
        <SectionHeader level={2} id="dc-list"
          title={t("swIntelPeople.decisionsStatDecisions")} />
        <ul className={s.list}>
          {ds.map((d) => <Row key={d.id} i={i} d={d} write={write} />)}
        </ul>
      </Card>
      {write && <Add i={i} />}
    </section>
  );
}

function Row(p: { i: Intel; d: Decision; write: boolean }) {
  const { i, d } = p;
  const { t } = useLocale();
  const [result, setResult] = useState<DecisionResult>("met");
  const [learned, setLearned] = useState("");
  const late = d.result === null && i.today > d.reviewOn;
  return (
    <Card as="li" variant="flat" pad="md" container>
      <div className={s.cardHead}>
        <SectionHeader level={3} title={d.title} />
        <Mark state={d.result !== null ? "done" : late ? "warn" : "open"}>
          {d.result !== null ? t(RESULT[d.result]) : late
            ? t("swIntelPeople.decisionsOverdue")
            : t("swIntelPeople.decisionsNotDue")}</Mark>
      </div>
      <p className={s.muted}>{t("swIntelPeople.decisionsRowMeta", {
        type: t(TYPE[d.type]), expected: d.expected, measure: d.measure,
        date: dayText(d.reviewOn) })}</p>
      {d.result !== null && <p className={s.body}>
        {t("swIntelPeople.decisionsLearned", { text: d.learned })}</p>}
      {d.result === null && p.write && i.today >= d.reviewOn && (
        <form className={s.form} onSubmit={(e) => {
          e.preventDefault();
          i.do({ type: "decision-review", id: d.id, result, learned,
            on: i.today });
          i.audit("people.decision-reviewed", "Decision log",
            "A decision was reviewed against what was expected.");
          setLearned("");
        }}>
          <label className={s.field}>{t("swIntelPeople.decisionsResult")}
            <select className={s.input} value={result}
              onChange={(e) => setResult(e.target.value as DecisionResult)}>
              {(Object.keys(RESULT) as DecisionResult[]).map((r) => (
                <option key={r} value={r}>{t(RESULT[r])}</option>))}
            </select></label>
          <label className={s.field}>{t("swIntelPeople.decisionsWhatLearned")}
            <textarea className={`${s.input} ${s.area}`} value={learned}
              onChange={(e) => setLearned(e.target.value)} /></label>
          <div className={s.row}>
            <button type="submit" className={`${b.btn} ${b.secondary}`}>
              {t("swIntelPeople.decisionsRecordReview")}</button>
          </div>
        </form>)}
      {d.result === null && i.today < d.reviewOn && p.write && (
        <p className={s.muted}>{t("swIntelPeople.decisionsReviewFrom",
          { date: dayText(d.reviewOn) })}</p>)}
    </Card>
  );
}

function Add(p: { i: Intel }) {
  const { i } = p;
  const { t } = useLocale();
  const [type, setType] = useState<DecisionType>("hire");
  const [title, setTitle] = useState("");
  const [expected, setExpected] = useState("");
  const [measure, setMeasure] = useState("");
  const [review, setReview] = useState("");
  const ok = title.trim() !== "" && expected.trim() !== "" &&
    measure.trim() !== "" && review !== "";
  return (
    <Card as="section" labelledBy="dc-add" container>
      <form onSubmit={(e) => {
        e.preventDefault();
        if (!ok) return;
        i.do({ type: "decision-add", decision: { id: `dc-${String(
          i.is.decisions.length + 1).padStart(3, "0")}`, type,
        title: title.trim(), expected: expected.trim(),
        measure: measure.trim(), reviewOn: review, recordedOn: i.today,
        recordedByRole: ROLE_OF(i), result: null, learned: "",
        reviewedOn: null } });
        i.audit("people.decision-recorded", "Decision log",
          "A decision was recorded with its expected outcome.");
        setTitle(""); setExpected(""); setMeasure(""); setReview("");
      }}>
        <SectionHeader level={2} id="dc-add"
          title={t("swIntelPeople.decisionsRecord")} />
        <div className={s.form}>
          <label className={s.field}>{t("swIntelPeople.decisionsColType")}
            <select className={s.input} value={type}
              onChange={(e) => setType(e.target.value as DecisionType)}>
              {(Object.keys(TYPE) as DecisionType[]).map((k) => (
                <option key={k} value={k}>{t(TYPE[k])}</option>))}
            </select></label>
          <label className={s.field}>{t("swIntelPeople.decisionsFieldTitle")}
            <input className={s.input} value={title}
              onChange={(e) => setTitle(e.target.value)} /></label>
          <label className={s.field}>
            {t("swIntelPeople.decisionsFieldExpected")}
            <input className={s.input} value={expected}
              onChange={(e) => setExpected(e.target.value)} /></label>
          <label className={s.field}>
            {t("swIntelPeople.decisionsFieldMeasure")}
            <input className={s.input} value={measure}
              onChange={(e) => setMeasure(e.target.value)} /></label>
          <label className={s.field}>{t("swIntelPeople.decisionsFieldReview")}
            <input className={s.input} type="date" value={review}
              onChange={(e) => setReview(e.target.value)} /></label>
          <div className={s.row}>
            <button type="submit" className={`${b.btn} ${b.primary}`}
              disabled={!ok}>{t("swIntelPeople.decisionsRecordIt")}</button>
          </div>
        </div>
      </form>
    </Card>
  );
}
