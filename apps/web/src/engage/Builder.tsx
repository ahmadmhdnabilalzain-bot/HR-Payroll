import { useState } from "react";
import { addDays } from "@payroll/engine";
import { hrefOf, navigate } from "../demo/route";
import b from "../ui/button.module.css";
import { canBuild } from "./access";
import { QuestionEditor } from "./QuestionEditor";
import { AudienceFields } from "./AudienceFields";
import { NotAvailable, Page, Problems } from "./parts";
import { publish, saveDraft } from "./steps";
import { newSurveyId } from "./state";
import { useEngage, type Engage } from "./useEngage";
import type { Question, SurveyDef } from "./types";
import { MIN_GROUP } from "../intel/people/data";
import s from "./engage.module.css";

const blank = (e: Engage): SurveyDef => ({ id: newSurveyId(e.s),
  title: "", intro: "", audience: { kind: "company" }, anonymous: true,
  minGroup: MIN_GROUP, opensOn: e.today, closesOn: addDays(e.today, 14),
  closedNow: false, status: "draft", questions: [], createdBy:
  e.viewer.me });

const newQuestion = (qs: Question[]): Question => ({ kind: "rating",
  id: `q${String(Math.max(0, ...qs.map((q) => Number(q.id.slice(1)) || 0))
    + 1)}`, text: "", options: [] });

/**
 * `#/engage/builder[/<id>]`: HR makes a survey: its questions, who is
 * asked, whether it is anonymous (and the smallest group results show
 * for), when it opens and closes. Save keeps a draft; Publish checks
 * every question first and says plainly what is missing.
 */
export function Builder(p: { id?: string }) {
  const e = useEngage();
  const found = p.id === undefined ? undefined : e.view.survey(p.id);
  if (!canBuild(e.viewer) || (p.id !== undefined &&
    (found === undefined || found.phase !== "draft"))) {
    return <NotAvailable />;
  }
  return <Form key={p.id ?? "new"} e={e} start={found?.def ?? blank(e)} />;
}

function Form(p: { e: Engage; start: SurveyDef }) {
  const { e } = p;
  const { say } = e;
  const [def, set] = useState<SurveyDef>(p.start);
  const [bad, setBad] = useState<string[]>([]);
  const put = (patch: Partial<SurveyDef>): void => set({ ...def, ...patch });
  const edit = (i: number, q: Question): void => put({ questions:
    def.questions.map((x, k) => k === i ? q : x) });
  const move = (i: number, by: -1 | 1): void => {
    const qs = [...def.questions];
    const [x] = qs.splice(i, 1);
    qs.splice(i + by, 0, x!);
    put({ questions: qs });
  };
  const done = (list: string[]): void => {
    setBad(list);
    if (list.length === 0) navigate("engage", "survey", def.id);
  };
  return (
    <Page id="eg-builder" title={say("bd.title")} lede={say("bd.lede")}
      back={{ label: say("sv.title"), href: hrefOf("engage") }}>
      <div className={s.form}>
        <label className={s.field}><span>{say("bd.name")}</span>
          <input className={s.input} value={def.title}
            onChange={(x) => put({ title: x.target.value })} /></label>
        <label className={s.field}><span>{say("bd.intro")}</span>
          <textarea className={s.input} rows={2} value={def.intro}
            onChange={(x) => put({ intro: x.target.value })} /></label>
        <AudienceFields e={e} def={def} onChange={put} />
        <div className={s.row}>
          <label className={s.field}><span>{say("bd.opens")}</span>
            <input className={s.input} type="date" value={def.opensOn}
              onChange={(x) => put({ opensOn: x.target.value })} /></label>
          <label className={s.field}><span>{say("bd.closes")}</span>
            <input className={s.input} type="date" value={def.closesOn}
              onChange={(x) => put({ closesOn: x.target.value })} /></label>
        </div>
      </div>
      <section className={s.section} aria-labelledby="eg-bq">
        <h2 id="eg-bq" className={s.h2}>{say("sv.questions")}</h2>
        <ol className={s.list}>
          {def.questions.map((q, i) => (
            <QuestionEditor key={q.id} n={i + 1} q={q} say={say}
              last={i === def.questions.length - 1}
              onChange={(x) => edit(i, x)} onMove={(by) => move(i, by)}
              onRemove={() => put({ questions: def.questions.filter(
                (_x, k) => k !== i) })} />))}
        </ol>
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => put({ questions: [...def.questions,
              newQuestion(def.questions)] })}>{say("bd.add")}</button>
        </div>
      </section>
      <Problems list={bad} />
      <div className={s.actions}>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => done(saveDraft(e, tidy(def)))}>{say("bd.save")}
        </button>
        <button type="button" className={`${b.btn} ${b.primary}`}
          onClick={() => done(publish(e, tidy(def)))}>{say("sv.publish")}
        </button>
      </div>
    </Page>
  );
}

/** Blank option lines out, wording trimmed, before anything is saved. */
const tidy = (d: SurveyDef): SurveyDef => ({ ...d, title: d.title.trim(),
  questions: d.questions.map((q) => ({ ...q, text: q.text.trim(),
    options: q.kind === "single" || q.kind === "multi"
      ? q.options.map((o) => o.trim()).filter((o) => o !== "") : [] })) });
