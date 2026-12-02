import { useState } from "react";
import { hrefOf } from "../demo/route";
import { formatDate } from "../i18n/format";
import b from "../ui/button.module.css";
import { Card } from "../ui/kit";
import { canBuild, canReadResults } from "./access";
import { membersOf, audienceText } from "./people";
import { NotAvailable, Page, Pill, Problems, Strip } from "./parts";
import { Results } from "./Results";
import { resultsOf } from "./results";
import { closeNow, publish } from "./steps";
import { useEngage, type Engage } from "./useEngage";
import type { SurveyRow } from "./model";
import s from "./engage.module.css";

/**
 * `#/engage/survey/<id>`: one survey. A draft shows its questions and
 * the way to publish; an open one shows how many have answered (no
 * results until it closes) and HR's Close now; a closed one shows its
 * results, by team, under the group-size rule.
 */
export function SurveyPage(p: { id: string }) {
  const e = useEngage();
  const [bad, setBad] = useState<string[]>([]);
  const row = e.view.survey(p.id);
  if (row === undefined || !canReadResults(e.viewer) ||
    (row.phase === "draft" && !canBuild(e.viewer))) return <NotAvailable />;
  const { say, lang, d } = e;
  const def = row.def;
  return (
    <Page id="eg-survey" title={def.title} lede={def.intro}
      back={{ label: say("sv.title"), href: hrefOf("engage") }}
      actions={<Actions e={e} row={row} onBad={setBad} />}>
      <Strip items={[[say("sv.status"), say(`phase.${row.phase}`)],
        [say("sv.audience"), audienceText(d, def.audience)],
        [say("sv.asked"), row.invited],
        [say("sv.in"), row.answered.length],
        [say("sv.opens"), formatDate(def.opensOn, lang)],
        [say("sv.closes"), formatDate(def.closesOn, lang)]]} />
      <Problems list={bad} />
      <p className={s.basis}>{def.anonymous
        ? say("sv.anonNote", { n: row.min }) : say("sv.namedNote")}</p>
      {row.phase === "closed" ? <Results surveyId={def.id} qs={def.questions}
        results={resultsOf(def.questions, row.responses, row.min)} />
        : <Waiting row={row} e={e} />}
      <Questions row={row} e={e} />
      {!def.anonymous && row.phase !== "draft" && <Who row={row} e={e} />}
    </Page>
  );
}

function Waiting(p: { row: SurveyRow; e: Engage }) {
  const { say, lang } = p.e;
  const r = p.row;
  return (
    <p className={s.meta} role="status">
      {r.phase === "draft" ? say("sv.draftNote")
        : r.phase === "scheduled" ? say("sv.opensOn", {
          date: formatDate(r.def.opensOn, lang) })
          : say("sv.after", { date: formatDate(r.def.closesOn, lang) })}
    </p>
  );
}

function Questions(p: { row: SurveyRow; e: Engage }) {
  const { say } = p.e;
  if (p.row.phase === "closed") return null;
  return (
    <section className={s.section} aria-labelledby="eg-qs">
      <h2 id="eg-qs" className={s.h2}>{say("sv.questions")}</h2>
      <ol className={s.list}>
        {p.row.def.questions.map((q) => (
          <Card as="li" key={q.id} pad="md" informational className={s.card}>
            <span>{q.text}</span>
            <span className={s.meta}>{say(`kind.${q.kind}`)}
              {q.options.length > 0 ? `: ${q.options.join(", ")}` : ""}
            </span>
          </Card>))}
      </ol>
    </section>
  );
}

/** A named survey only: who has answered, not what. */
function Who(p: { row: SurveyRow; e: Engage }) {
  const { say, nameOf, d } = p.e;
  const asked = membersOf(d, p.row.def.audience);
  const has = (id: string): boolean => p.row.answered.includes(id);
  return (
    <section className={s.section} aria-labelledby="eg-who">
      <h2 id="eg-who" className={s.h2}>{say("sv.who")}</h2>
      <p className={s.meta}>{say("sv.whoNote")}</p>
      <ul className={s.list}>
        {asked.map((x) => <li key={x.id}>{nameOf(x.id)}{" "}
          <Pill strong={has(x.id)}>{has(x.id) ? say("sv.did")
            : say("sv.notYet")}</Pill></li>)}
      </ul>
    </section>
  );
}

function Actions(p: { e: Engage; row: SurveyRow;
  onBad: (list: string[]) => void }) {
  const { say, viewer } = p.e;
  const [sure, setSure] = useState(false);
  const r = p.row;
  if (!canBuild(viewer)) return null;
  if (r.phase === "draft") {
    return (
      <>
        <a className={`${b.btn} ${b.secondary}`}
          href={hrefOf("engage", "builder", r.def.id)}>{say("sv.edit")}</a>
        <button type="button" className={`${b.btn} ${b.primary}`}
          onClick={() => p.onBad(publish(p.e, r.def))}>
          {say("sv.publish")}</button>
      </>
    );
  }
  if (r.phase === "closed") return null;
  return sure ? (
    <>
      <span role="status">{say("sv.closeAsk")}</span>
      <button type="button" className={`${b.btn} ${b.primary}`}
        onClick={() => { closeNow(p.e, r.def); setSure(false); }}>
        {say("sv.closeYes")}</button>
      <button type="button" className={`${b.btn} ${b.secondary}`}
        onClick={() => setSure(false)}>{say("sv.cancel")}</button>
    </>
  ) : (
    <button type="button" className={`${b.btn} ${b.secondary}`}
      onClick={() => setSure(true)}>{say("sv.close")}</button>
  );
}
