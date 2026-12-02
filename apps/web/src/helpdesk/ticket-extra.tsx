import { useState } from "react";
import { Explainable } from "../components/explain";
import b from "../ui/button.module.css";
import { deskHref, Field } from "./bits";
import type { Ticket } from "./model";
import { suggestArticles } from "./rules";
import { routedExplain, suggestExplain } from "./ticket-explain";
import type { Desk } from "./useDesk";
import s from "./helpdesk.module.css";
import { Card } from "../ui/kit";
import x from "./tickets.module.css";

/** Help articles that share words with the text, each with its why. */
export function Suggested(p: { desk: Desk; subject: string; body: string;
  kind: "customer" | "staff"; id: string; title?: boolean }) {
  const { desk } = p;
  const list = suggestArticles(p.subject, p.body, desk.w.articles, p.kind);
  if (list.length === 0 && p.title !== true) return null;
  return (
    <Card pad="none" container>
      <section className={s.panel} aria-label={desk.say("tk.sg.title")}>
      <h2 className={x.sub}>{desk.say("tk.sg.title")}</h2>
      {list.length === 0 ? <p className={s.muted}>{desk.say("tk.sg.none")}</p>
        : <ul className={s.list}>
          {list.map((g) => (
            <li key={g.article.id} className={s.item}>
              <a className={x.tap} href={deskHref("articles",
                g.article.id)}>{g.article.title[desk.lang]}</a>
              <Explainable explanation={suggestExplain(desk, g,
                `hd-sg-${p.id}-${g.article.id}`)}>
                <span>{desk.say("tk.sg.why")}</span></Explainable>
            </li>))}
        </ul>}
    </section></Card>
  );
}

/** Why this queue and priority. */
export function RoutedWhy(p: { desk: Desk; t: Ticket }) {
  const { desk, t } = p;
  return (
    <p className={x.facts}>
      <Explainable explanation={routedExplain(desk, t)}>
        <span>{desk.say("tk.why.open")}</span></Explainable>
    </p>
  );
}

/** The satisfaction request of a closed ticket: shown when answered,
 * a form when it is not (agents record it, a requester gives their own). */
export function SurveyBox(p: { desk: Desk; t: Ticket; own: boolean }) {
  const { desk, t, own } = p;
  const { say } = desk;
  const [score, setScore] = useState(0);
  const [comment, setComment] = useState("");
  const [err, setErr] = useState("");
  const sv = t.survey;
  if (t.status !== "closed" || sv === null) return null;
  const may = own ? t.employeeId === desk.me && desk.access !== "read"
    : desk.canWork;
  if (sv.score !== null) return (
    <Card pad="none" container>
      <section className={s.panel} aria-label={say("tk.sv.title")}>
      <h2 className={x.sub}>{say("tk.sv.title")}</h2>
      <p>{say("tk.sv.score", { n: sv.score })}</p>
      {sv.comment === "" ? null : <p className={s.muted}>{sv.comment}</p>}
    </section></Card>);
  if (!may) return null;
  const head = say(own ? "tk.sv.mine.title" : "tk.sv.rec.title");
  const go = (): void => {
    if (score < 1) { setErr(say("tk.sv.need")); return; }
    setErr("");
    desk.act({ type: "hd-survey-answer", id: t.id, score, comment,
      by: desk.me, at: desk.now });
  };
  return (
    <Card pad="none" container><section className={s.panel} aria-label={head}>
      <h2 className={x.sub}>{head}</h2>
      <p className={s.muted}>{say("tk.sv.ask")}</p>
      <div className={x.score} role="group" aria-label={say("tk.sv.ask")}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" aria-pressed={score === n}
            onClick={() => setScore(n)}>{n}</button>))}
      </div>
      <Field label={say("tk.sv.comment")}>
        <textarea value={comment}
          onChange={(e) => setComment(e.target.value)} /></Field>
      {err === "" ? null : <p className={s.error} role="alert">{err}</p>}
      <div className={s.actions}>
        <button type="button" className={`${b.btn} ${b.primary}`}
          onClick={go}>{say("tk.sv.go")}</button>
      </div>
    </section></Card>
  );
}
