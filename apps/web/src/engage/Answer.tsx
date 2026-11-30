import { useState } from "react";
import { hrefOf, navigate } from "../demo/route";
import b from "../ui/button.module.css";
import { canAnswer } from "./access";
import { groupOf, membersOf } from "./people";
import { NotAvailable, Page, Problems } from "./parts";
import { useEngage, type Engage } from "./useEngage";
import { answerProblems, tell } from "./validate";
import type { Answers, AnswerValue, Question, SurveyDef } from "./types";
import s from "./engage.module.css";

/**
 * `#/engage/answer/<id>`: answer an open survey I am asked in, once. An
 * anonymous answer is stored with my team only: no name, no device, and
 * the audit line says only that a survey was answered.
 */
export function Answer(p: { id: string }) {
  const e = useEngage();
  const row = e.view.survey(p.id);
  const asked = row !== undefined && membersOf(e.d, row.def.audience)
    .some((x) => x.id === e.viewer.me);
  if (row === undefined || row.phase !== "open" || !asked ||
    !canAnswer(e.viewer)) return <NotAvailable />;
  if (row.answered.includes(e.viewer.me)) {
    return (
      <Page id="eg-answer" title={row.def.title} lede={e.say("an.already")}
        back={{ label: e.say("my.title"), href: hrefOf("engage", "mine") }}>
        <p><a className={`${b.btn} ${b.secondary}`}
          href={hrefOf("engage", "mine")}>{e.say("my.title")}</a></p>
      </Page>
    );
  }
  return <Form e={e} def={row.def} />;
}

function Form(p: { e: Engage; def: SurveyDef }) {
  const { e, def } = p;
  const { say } = e;
  const [a, set] = useState<Answers>({});
  const [bad, setBad] = useState<string[]>([]);
  const send = (): void => {
    const list = tell(say, answerProblems(def, a));
    setBad(list);
    if (list.length > 0) return;
    e.act({ type: "engage-answer", surveyId: def.id, by: e.viewer.me,
      group: groupOf(e.d, e.viewer.me, def.audience), answers: a,
      anonymous: def.anonymous }, "toast.answered");
    navigate("engage", "mine");
  };
  return (
    <Page id="eg-answer" title={def.title} lede={def.intro}
      back={{ label: say("my.title"), href: hrefOf("engage", "mine") }}>
      <p className={s.basis}>{def.anonymous ? say("an.anon")
        : say("an.named")}</p>
      <div className={s.form}>
        {def.questions.map((q, i) => (
          <Field key={q.id} n={i + 1} q={q} e={e} value={a[q.id]}
            onChange={(v) => set({ ...a, [q.id]: v })} />))}
      </div>
      <Problems list={bad} />
      <div className={s.actions}>
        <button type="button" className={`${b.btn} ${b.primary}`}
          onClick={send}>{say("an.send")}</button>
        <a className={`${b.btn} ${b.secondary}`}
          href={hrefOf("engage", "mine")}>{say("sv.cancel")}</a>
      </div>
    </Page>
  );
}

function Field(p: { n: number; q: Question; e: Engage;
  value: AnswerValue | undefined; onChange(v: AnswerValue): void }) {
  const { q, e } = p;
  const { say } = e;
  const legend = `${String(p.n)}. ${q.text}`;
  if (q.kind === "text") {
    return (
      <label className={s.field}><span>{legend}</span>
        <textarea className={s.input} rows={3} value={String(p.value ?? "")}
          onChange={(x) => p.onChange(x.target.value)} /></label>
    );
  }
  const opts: { value: AnswerValue; label: string }[] =
    q.kind === "rating" ? [1, 2, 3, 4, 5].map((v) =>
      ({ value: v, label: String(v) }))
      : q.kind === "yesno" ? [{ value: "yes", label: say("ex.yes") },
        { value: "no", label: say("ex.no") }]
        : q.options.map((o) => ({ value: o, label: o }));
  const multi = q.kind === "multi";
  const on = (v: AnswerValue): boolean => multi
    ? Array.isArray(p.value) && p.value.includes(String(v))
    : p.value === v;
  const click = (v: AnswerValue): void => p.onChange(multi
    ? (on(v) ? (p.value as string[]).filter((x) => x !== v)
      : [...(Array.isArray(p.value) ? p.value : []), String(v)]) : v);
  return (
    <fieldset className={s.fieldset}>
      <legend>{legend}</legend>
      {q.kind === "rating" && <span className={s.meta}>
        {say("an.scale")}</span>}
      <div className={s.scale} role="group" aria-label={legend}>
        {opts.map((o) => (
          <button key={String(o.value)} type="button"
            aria-pressed={on(o.value)}
            className={`${b.btn} ${on(o.value) ? b.primary : b.secondary}`}
            onClick={() => click(o.value)}>{o.label}</button>))}
      </div>
    </fieldset>
  );
}
