import { Explainable } from "../components/explain";
import { Card } from "../ui/kit";
import { explainFigure, type Basis } from "./explain";
import { figureText } from "./figure";
import type { GroupResult, QResult, SurveyResults } from "./results";
import type { Question } from "./types";
import { Bar } from "./parts";
import { useEngage, type Engage } from "./useEngage";
import s from "./engage.module.css";

/**
 * The results of a closed survey, question by question: the whole
 * survey, then by team. A team under the minimum shows no figure and
 * says why; every figure that is shown opens its working in the explain
 * drawer. Comments are for the whole survey and never carry a team.
 */
export function Results(p: { surveyId: string; qs: Question[];
  results: SurveyResults }) {
  const e = useEngage();
  const { say } = e;
  const r = p.results;
  return (
    <section className={s.section} aria-labelledby="eg-results">
      <h2 id="eg-results" className={s.h2}>{say("res.title")}</h2>
      <p className={s.basis}>{say("res.rule", { n: r.min })}</p>
      {!r.shown && <div role="status">
        <Card variant="tinted" tone="attention" pad="sm" informational
          className={s.warn}>
          {say("res.tooFew", { n: r.min, total: r.total })}
        </Card>
      </div>}
      <ul className={s.list}>
        {p.qs.map((q, i) => (
          <Card as="li" key={q.id} pad="md" container className={s.card}>
            <h3 className={s.cardTitle}>{`${String(i + 1)}. ${q.text}`}</h3>
            <Question e={e} surveyId={p.surveyId} q={q} r={r} />
          </Card>))}
      </ul>
    </section>
  );
}

function Question(p: { e: Engage; surveyId: string; q: Question;
  r: SurveyResults }) {
  const { say } = p.e;
  const all = p.r.overall?.find((x) => x.qid === p.q.id);
  const basis = (group: string | null) => ({ surveyId: p.surveyId, group,
    min: p.r.min, total: p.r.total });
  return (
    <>
      {all !== undefined && (
        <div className={s.section}>
          <p className={s.meta}>{say("res.overall")}</p>
          <Explainable explanation={explainFigure(p.q, all, basis(null),
            say)}>
            <strong>{figureText(all, say)}</strong>
          </Explainable>
          <Detail q={p.q} r={all} e={p.e} />
        </div>)}
      {p.q.kind === "text" ? <p className={s.meta}>{say("res.notByTeam")}</p>
        : <Teams e={p.e} q={p.q} r={p.r} basis={basis} />}
    </>
  );
}

function Teams(p: { e: Engage; q: Question; r: SurveyResults;
  basis: (g: string | null) => Basis }) {
  const { say } = p.e;
  return (
    <div className={s.tableWrap}>
      <table className={s.table}>
        <caption className="visually-hidden">{say("res.byTeam")}</caption>
        <thead><tr><th scope="col">{say("res.team")}</th>
          <th scope="col">{say("res.answers")}</th>
          <th scope="col">{say("res.result")}</th></tr></thead>
        <tbody>
          {p.r.groups.map((g) => (
            <tr key={g.group}><td>{g.group}</td>
              <td>{g.n ?? "–"}</td>
              <td><Cell e={p.e} q={p.q} g={g}
                basis={p.basis(g.group)} /></td></tr>))}
        </tbody>
      </table>
    </div>
  );
}

function Cell(p: { e: Engage; q: Question; g: GroupResult;
  basis: Basis }) {
  const { say } = p.e;
  const r = p.g.results?.find((x) => x.qid === p.q.id);
  if (p.g.hidden || r === undefined) {
    return <span>{p.g.why === "secondary"
      ? say("res.held") : say("res.small", { n: p.basis.min })}</span>;
  }
  return (
    <Explainable explanation={explainFigure(p.q, r, p.basis, p.e.say)}>
      {figureText(r, say)}
    </Explainable>
  );
}

/** The spread behind the headline figure: bars with their numbers. */
function Detail(p: { q: Question; r: QResult; e: Engage }) {
  const { say } = p.e;
  const r = p.r;
  if (r.kind === "rating") {
    return <>{(r.dist ?? []).map((k, i) => <Bar key={i} label={say(
      "res.stars", { v: i + 1 })} value={k} of={r.n}
      text={String(k)} />)}</>;
  }
  if (r.kind === "yesno") {
    return <>
      <Bar label={say("ex.yes")} value={r.yes ?? 0} of={r.n}
        text={String(r.yes ?? 0)} />
      <Bar label={say("ex.no")} value={r.no ?? 0} of={r.n}
        text={String(r.no ?? 0)} /></>;
  }
  if (r.kind === "text") {
    return <ul className={s.list} aria-label={say("res.comments")}>
      {(r.comments ?? []).map((t) => <li key={t} className={s.quote}>{t}</li>)}
    </ul>;
  }
  return <>{Object.entries(r.counts ?? {}).map(([o, k]) => (
    <Bar key={o} label={o} value={k} of={r.n} text={String(k)} />))}</>;
}
