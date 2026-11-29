import { useState } from "react";
import type { CandidateStage } from "../demo/data/moves-types";
import { personFor } from "../demo/time-off";
import { useDemo } from "../demo/state";
import { itemHref } from "../item/href";
import b from "../ui/button.module.css";
import { PageHead } from "../ui/templates";
import { Sheet } from "../ui/templates";
import { rightsFor } from "./access";
import { candScore, FORWARD, STAGE_LABEL, stageAge } from "./cand";
import { candViews, isClosed, type CandView } from "./log";
import { hubHref, screenHref } from "./nav";
import { AddCandidate } from "./panels/AddCandidate";
import { reqByKey, reqViews } from "./reqs";
import { scoreText } from "./score";
import { useRec } from "./useRec";
import s from "./recruiting.module.css";

const COLS: CandidateStage[] = ["applied", "screening", "interview",
  "offer", "hired"];

/**
 * The pipeline board: a column for each stage, the person who owns the
 * stage, the days in it against the target, and the weighted score with
 * its basis when the order is by score. Buttons move a candidate
 * forward (drag does the same); a person decides, so nothing moves by
 * itself and "Not taken forward" opens the decision with its reason.
 */
export function Board(p: { reqKey?: string | undefined }) {
  const rec = useRec();
  const { data, state } = rec;
  const me = personFor(data, state.role);
  const [byScore, setByScore] = useState(false);
  const [adding, setAdding] = useState(false);
  const [over, setOver] = useState<CandidateStage | null>(null);
  const reqs = reqViews(data, state).filter((r) => state.role !== "manager"
    || r.hiringManagerId === me || r.request.raisedById === me ||
    true);
  const all = candViews(data, state).filter((c) =>
    rightsFor(data, state, c).open && (p.reqKey === undefined ||
      c.requisitionId === p.reqKey));
  const hr = state.role === "hr";
  const sees = state.role !== "manager" || all.some((c) =>
    rightsFor(data, state, c).why === "Hiring manager");
  const scoreOf = (c: CandView): number => candScore(data, state, c)
    .score ?? -1;
  const order = (xs: CandView[]): CandView[] => [...xs].sort((a, c) =>
    byScore ? scoreOf(c) - scoreOf(a) || a.appliedIso.localeCompare(
      c.appliedIso) : a.appliedIso.localeCompare(c.appliedIso));
  const move = (c: CandView, to: CandidateStage): void => {
    const key = `stage:${c.id}`;
    rec.run({ kind: "stage", candId: c.id, from: c.stageNow, to,
      reason: "Moved on by the recruiter", couple: { key, set: { value: to,
        from: c.stageNow, by: rec.me, role: rec.role, on: rec.on },
      before: state.moveSteps[key] ?? null } },
    `${c.name}: ${STAGE_LABEL[to]}.`);
  };
  const drop = (to: CandidateStage, id: string): void => {
    const c = all.find((x) => x.id === id);
    if (c !== undefined && hr && FORWARD[c.stageNow] === to) move(c, to);
    setOver(null);
  };
  const closed = all.filter((c) => c.stageNow === "rejected" ||
    c.stageNow === "withdrawn");
  const chosen = p.reqKey === undefined ? null : reqByKey(data, state,
    p.reqKey);
  return (
    <section className={s.page} aria-labelledby="board-h">
      <PageHead id="board-h" title={chosen === null ? "Pipeline"
        : `Pipeline: ${chosen.title}`}
      lede="Candidates by stage. Each stage has an owner and a target in
        days. A person moves everyone; nothing moves or rejects anyone
        by itself."
      back={{ label: "Recruiting", href: hubHref() }}
      actions={hr ? <button type="button" className={`${b.btn} ${b.primary}`}
        onClick={() => setAdding(true)}>Add a candidate</button> : null} />
      <div className={s.row}>
        {chosen !== null && <a className={`${b.btn} ${b.quiet}`}
          href={screenHref("board")}>All positions</a>}
        {sees && (
          <label><input type="checkbox" checked={byScore} onChange={(e) =>
            setByScore(e.target.checked)} /> Order by weighted score</label>
        )}
        {reqs.length > 1 && chosen === null && (
          <span className={s.quiet}>{reqs.filter((r) => r.status === "open")
            .length} open positions</span>)}
      </div>
      {byScore && (
        <p className={s.note}>Ordered by weighted score, highest first:
          the average of the scorecards filed, each a weighted mean of
          ratings from 1 to 5 using the role's weights, shown on each
          candidate. People without a scorecard come last. It is
          arithmetic on ratings people entered. A person decides.</p>
      )}
      <div className={s.board}>
        {COLS.map((stage) => {
          const rule = data.recruiting.stageRules.find((r) =>
            r.stage === stage)!;
          const here = order(all.filter((c) => c.stageNow === stage));
          return (
            <div key={stage} className={s.col} data-over={over === stage}
              role="group" aria-label={`${rule.label}, ${here.length}`}
              onDragOver={(e) => { if (hr) { e.preventDefault();
                setOver(stage); } }} onDragLeave={() => setOver(null)}
              onDrop={(e) => drop(stage, e.dataTransfer.getData(
                "text/plain"))}>
              <div className={s.colHead}><span>{rule.label}</span>
                <span>{here.length}</span></div>
              <span className={s.colMeta}>{rule.ownerText}{rule.days > 0
                ? `, target ${rule.days} days` : ""}</span>
              {here.map((c) => (
                <Card key={c.id} c={c} byScore={byScore} sees={sees}
                  hr={hr} onMove={move} />))}
              {here.length === 0 && <span className={s.quiet}>Nobody
                here.</span>}
            </div>
          );
        })}
      </div>
      {closed.length > 0 && (
        <div className={s.group}>
          <h2 className={s.h3}>Closed, {closed.length}</h2>
          <ul className={s.chain}>
            {closed.map((c) => (
              <li key={c.id}><a href={itemHref("rec-candidate", c.id)}>
                {c.name}</a><span className={s.quiet}>{STAGE_LABEL[
                c.stageNow]}</span></li>))}
          </ul>
        </div>
      )}
      <Sheet open={adding} title="Add a candidate"
        onClose={() => setAdding(false)}>
        <AddCandidate {...(p.reqKey === undefined ? {}
          : { reqKey: p.reqKey })} onDone={() => setAdding(false)} />
      </Sheet>
    </section>
  );
}

function Card(p: { c: CandView; byScore: boolean; sees: boolean;
  hr: boolean; onMove(c: CandView, to: CandidateStage): void }) {
  const { data, state } = useDemo();
  const { c } = p;
  const age = stageAge(data, c);
  const next = FORWARD[c.stageNow];
  const score = p.sees ? candScore(data, state, c) : null;
  const req = reqByKey(data, state, c.requisitionId);
  return (
    <div className={s.card} draggable={p.hr && next !== undefined}
      onDragStart={(e) => e.dataTransfer.setData("text/plain", c.id)}>
      <a className={s.cardName} href={itemHref("rec-candidate", c.id)}>
        {c.name}</a>
      <span className={s.quiet}>{req?.title ?? ""}{c.source === "Referral"
        ? ", referral" : ""}</span>
      {c.stageNow !== "hired" && (
        <span className={age.late ? s.late : s.quiet}>{age.days} day{
          age.days === 1 ? "" : "s"} in stage{age.late ? ", late" : ""}
        </span>)}
      {score !== null && (p.byScore || score.score !== null) && (
        <span className={s.quiet}>Score {scoreText(score)} from {
          score.cards} scorecard{score.cards === 1 ? "" : "s"}</span>)}
      {p.hr && !isClosed(c) && (
        <div className={s.row}>
          {next !== undefined && (
            <button type="button" className={`${b.btn} ${b.secondary}`}
              onClick={() => p.onMove(c, next)}>Move to {
                STAGE_LABEL[next]}<span className="visually-hidden">,
                {" "}{c.name}</span></button>)}
          {c.stageNow === "interview" && (
            <a className={`${b.btn} ${b.secondary}`} href={itemHref(
              "rec-candidate", c.id)}>Offer or decide</a>)}
        </div>
      )}
    </div>
  );
}
