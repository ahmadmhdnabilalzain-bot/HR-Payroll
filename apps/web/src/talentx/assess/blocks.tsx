import { CRITERIA, type CardSummary, type Score } from "./model";
import { Why } from "./parts";
import type { Say } from "./words";
import s from "./assess.module.css";

type Lang = "en" | "ar";

/** The average and spread of a slot's scorecards, with the working. */
export function CardsSummary(p: { sum: CardSummary; say: Say; lang: Lang;
  nameOf: (id: string) => string }) {
  const { sum, say } = p;
  if (sum.count === 0 || sum.average === null) {
    return <p className={s.muted}>{say("card.noneYet")}</p>;
  }
  const spread = sum.spread === null ? say("card.spreadNone")
    : say("card.spread", { spread: sum.spread });
  return (
    <div className={s.stat}>
      <span>{say("card.avg", { avg: sum.average })}</span>
      <span>{spread}</span>
      <Why label={say("why")} title={say("why.cards")}>
        <ol className={s.whyList}>
          {sum.lines.map((l) => (
            <li key={l.interviewerId}>{say("card.by", {
              name: p.nameOf(l.interviewerId),
              mean: Math.round(l.mean * 100) / 100 })}</li>))}
          <li>{say("why.cards1")}</li>
          <li>{say("why.cards2", { avg: sum.average })}</li>
          <li>{sum.spread === null ? say("card.spreadNone")
            : say("why.cards3", { spread: sum.spread })}</li>
          {sum.perCriterion.map((c) => (
            <li key={c.id}>{say("why.crit", {
              criterion: CRITERIA.find((k) => k.id === c.id)![p.lang],
              avg: c.average })}</li>))}
        </ol>
      </Why>
    </div>
  );
}

/** A question set's score with the points of every question. */
export function ScoreView(p: { score: Score | null; mark: number;
  say: Say }) {
  const { score, say } = p;
  if (score === null) return <p className={s.muted}>{say("score.none")}</p>;
  return (
    <div className={s.stat}>
      <span>{say("score.line", { earned: score.earned,
        total: score.total, percent: score.percent })}</span>
      <span>{say(score.pass ? "score.pass" : "score.fail",
        { mark: p.mark })}</span>
      <Why label={say("why")} title={say("score.why")}
        lede={say("score.rule")}>
        <ol className={s.whyList}>
          {score.rows.map((r) => (
            <li key={r.id}>{say("score.q", { text: r.text,
              earned: r.earned, points: r.points })}</li>))}
          <li>{say("score.line", { earned: score.earned,
            total: score.total, percent: score.percent })}</li>
          <li>{say("score.pm", { mark: p.mark })}</li>
        </ol>
      </Why>
    </div>
  );
}
