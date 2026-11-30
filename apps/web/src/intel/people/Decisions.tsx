import { useState } from "react";
import {
  aggregateDecisions,
  type Decision,
  type DecisionResult,
  type DecisionType,
} from "./data";
import b from "../../ui/button.module.css";
import { DownloadDoc } from "../../ui/DownloadDoc";
import { Empty, PageHead } from "../../ui/templates";
import { canDecisions, canRecordDecision } from "./access";
import { decisionsDoc } from "./docs";
import { css as s, dayText, Mark, NotAvailable, Notice, Strip } from "./parts";
import { useIntel, type Intel } from "./useIntel";

const TYPE: Record<DecisionType, string> = { hire: "Hire",
  promotion: "Promotion", budget: "Budget" };
const RESULT: Record<DecisionResult, string> = { met: "Met",
  partly: "Partly met", "not-met": "Not met" };

const ROLE_OF = (i: Intel): string => i.viewer.role === "gm"
  ? "General manager" : i.viewer.role === "hr" ? "HR manager"
    : "Finance officer";

/**
 * `#/intel/decisions`: what a big decision was meant to achieve, written
 * down when it is made and checked on its review date. The learning
 * view is by decision type. It has no person, manager or team column and
 * no accuracy score: it is not a ranking of anyone.
 */
export function DecisionsPage() {
  const i = useIntel();
  if (!i.is.settings.flags.decisions || !canDecisions(i.viewer)) {
    return <NotAvailable />;
  }
  const ds = i.is.decisions;
  const agg = aggregateDecisions(ds, i.today);
  const write = canRecordDecision(i.viewer);
  const overdue = agg.reduce((n, a) => n + a.overdue, 0);
  return (
    <section className={s.page} aria-labelledby="dc-h">
      <PageHead id="dc-h" title="Decision log"
        state={overdue > 0
          ? { word: `${String(overdue)} overdue`, tone: "warning" }
          : { word: "Up to date", tone: "success" }}
        lede={"What each big decision should achieve, checked after its " +
          "review date. Learning by type of decision, not a score for " +
          "anyone."}
        back={{ label: "People", href: "#/s/people" }}
        actions={<DownloadDoc doc={() => decisionsDoc(ds, agg, i.today)}
          filename="decision-log" />} />
      <Strip items={[["Decisions", ds.length],
        ["Reviewed", ds.filter((d) => d.result !== null).length],
        ["Review overdue", overdue]]} />
      <div className={s.section}>
        <h2 className={s.h2}>Learning by type</h2>
        <div className={s.tableWrap}>
          <table className={s.table}>
            <caption className="visually-hidden">By decision type</caption>
            <thead><tr><th scope="col">Type</th><th scope="col">Decisions
            </th><th scope="col">Reviewed</th><th scope="col">Met</th>
            <th scope="col">Partly met</th><th scope="col">Not met</th>
            <th scope="col">Overdue</th></tr></thead>
            <tbody>
              {agg.map((a) => (
                <tr key={a.type}><td>{TYPE[a.type]}</td><td>{a.total}</td>
                  <td>{a.reviewed}</td><td>{a.met}</td><td>{a.partly}</td>
                  <td>{a.notMet}</td><td>{a.overdue}</td></tr>))}
            </tbody>
          </table>
        </div>
        <Notice title="Not a ranking">This table has no names and no
          scores. A small number of decisions says little; read the
          sentences below it.</Notice>
      </div>
      <div className={s.section}>
        <h2 className={s.h2}>Decisions</h2>
        <ul className={s.list}>
          {ds.map((d) => <Row key={d.id} i={i} d={d} write={write} />)}
        </ul>
      </div>
      {write && <Add i={i} />}
    </section>
  );
}

function Row(p: { i: Intel; d: Decision; write: boolean }) {
  const { i, d } = p;
  const [result, setResult] = useState<DecisionResult>("met");
  const [learned, setLearned] = useState("");
  const late = d.result === null && i.today > d.reviewOn;
  return (
    <li className={s.item}>
      <div className={s.cardHead}>
        <h3 className={s.cardTitle}>{d.title}</h3>
        <Mark state={d.result !== null ? "done" : late ? "warn" : "open"}>
          {d.result !== null ? RESULT[d.result] : late ? "Review overdue"
            : "Not yet due"}</Mark>
      </div>
      <p className={s.muted}>{TYPE[d.type]}. Expected: {d.expected}
        {" "}Measure: {d.measure}. Review on {dayText(d.reviewOn)}.</p>
      {d.result !== null && <p className={s.body}>Learned: {d.learned}</p>}
      {d.result === null && p.write && i.today >= d.reviewOn && (
        <form className={s.form} onSubmit={(e) => {
          e.preventDefault();
          i.do({ type: "decision-review", id: d.id, result, learned,
            on: i.today });
          i.audit("people.decision-reviewed", "Decision log",
            "A decision was reviewed against what was expected.");
          setLearned("");
        }}>
          <label className={s.field}>Result
            <select className={s.input} value={result}
              onChange={(e) => setResult(e.target.value as DecisionResult)}>
              {(Object.keys(RESULT) as DecisionResult[]).map((r) => (
                <option key={r} value={r}>{RESULT[r]}</option>))}
            </select></label>
          <label className={s.field}>What was learned
            <textarea className={`${s.input} ${s.area}`} value={learned}
              onChange={(e) => setLearned(e.target.value)} /></label>
          <div className={s.row}>
            <button type="submit" className={`${b.btn} ${b.secondary}`}>
              Record the review</button>
          </div>
        </form>)}
      {d.result === null && i.today < d.reviewOn && p.write && (
        <p className={s.muted}>It can be reviewed from {dayText(d.reviewOn)}.
        </p>)}
    </li>
  );
}

function Add(p: { i: Intel }) {
  const { i } = p;
  const [type, setType] = useState<DecisionType>("hire");
  const [title, setTitle] = useState("");
  const [expected, setExpected] = useState("");
  const [measure, setMeasure] = useState("");
  const [review, setReview] = useState("");
  const ok = title.trim() !== "" && expected.trim() !== "" &&
    measure.trim() !== "" && review !== "";
  return (
    <form className={s.card} onSubmit={(e) => {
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
      <h2 className={s.cardTitle}>Record a decision</h2>
      <div className={s.form}>
        <label className={s.field}>Type
          <select className={s.input} value={type}
            onChange={(e) => setType(e.target.value as DecisionType)}>
            {(Object.keys(TYPE) as DecisionType[]).map((t) => (
              <option key={t} value={t}>{TYPE[t]}</option>))}
          </select></label>
        <label className={s.field}>The decision
          <input className={s.input} value={title}
            onChange={(e) => setTitle(e.target.value)} /></label>
        <label className={s.field}>What should it achieve
          <input className={s.input} value={expected}
            onChange={(e) => setExpected(e.target.value)} /></label>
        <label className={s.field}>How it will be measured
          <input className={s.input} value={measure}
            onChange={(e) => setMeasure(e.target.value)} /></label>
        <label className={s.field}>Review on
          <input className={s.input} type="date" value={review}
            onChange={(e) => setReview(e.target.value)} /></label>
        <div className={s.row}>
          <button type="submit" className={`${b.btn} ${b.primary}`}
            disabled={!ok}>Record it</button>
        </div>
      </div>
    </form>
  );
}
