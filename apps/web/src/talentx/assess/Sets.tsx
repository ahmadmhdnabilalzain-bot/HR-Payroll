import { useState } from "react";
import { Button } from "../../ui/Button";
import { PageHead } from "../../ui/templates";
import t from "../../ui/templates/templates.module.css";
import { Card, SectionHeader } from "../../ui/kit";
import { ScoreView } from "./blocks";
import { scoreOf, setProblem, type Assign, type QSet, type Question }
  from "./model";
import { seqOf, useAssess } from "./parts";
import { visible } from "./results";
import { refusal } from "./state";
import s from "./assess.module.css";

/** `#/talent-assess/sets`: build sets, give them out, enter answers. */
export function Sets() {
  const { say, world, state } = useAssess();
  const hr = state.role === "hr";
  return (
    <div className={t.page}>
      <PageHead title={say("set.title")} lede={say("set.lede")} />
      {hr && <PassMark />}
      {world.sets.length === 0 ? <p className={s.muted}>
        {say("set.empty")}</p> : (
        <ul className={s.list} aria-label={say("set.title")}>
          {world.sets.map((x) => <SetCard key={x.id} set={x} />)}
        </ul>)}
      {hr && <Builder />}
    </div>
  );
}

function PassMark() {
  const a = useAssess();
  const { say, world, run } = a;
  const [v, setV] = useState(String(world.passMark));
  const [err, setErr] = useState(false);
  const save = (): void => {
    const n = Number(v);
    setErr(!run({ kind: "mark", value: n }, "set.passDone"));
    void n;
  };
  return (
    <Card container pad="md">
      <div className={s.row}>
        <label className={s.field}>{say("set.pass")}
          <input className={s.input} inputMode="numeric" value={v}
            onChange={(e) => setV(e.target.value)} /></label>
        <Button onClick={save}>{say("set.passSave")}</Button>
        {err && <p className={s.error} role="alert">{say("set.passBad")}</p>}
      </div>
    </Card>
  );
}

function SetCard(p: { set: QSet }) {
  const a = useAssess();
  const { say, world, state, nameOf, data } = a;
  const set = p.set;
  const hr = state.role === "hr";
  const total = set.questions.reduce((n, q) => n + q.points, 0);
  const assigns = world.assigns.filter((x) => x.setId === set.id);
  const seq = seqOf(set.id);
  return (
    <li data-set={set.id}>
      <Card container pad="md">
        <div className={s.stack}>
          <SectionHeader title={set.title} sub={say("set.count", {
            n: set.questions.length, points: total })} />
          <ul className={s.list}>
            {assigns.map((x) => {
              const c = data.recruiting.candidates().find((k) =>
                k.id === x.candidateId);
              return (
                <li key={x.id} data-assign={x.id}>
                  <Card variant="flat" container pad="sm">
                    <div className={s.stack}>
                      <span className={s.text}>{c === undefined
                        ? x.candidateId : c.name}</span>
                      {x.answers === null ? (
                        <>
                          <p className={s.muted}>{say("set.waiting")}</p>
                          {hr && <AnswerForm set={set} assign={x} />}
                        </>
                      ) : <ScoreView say={say} mark={world.passMark}
                        score={scoreOf(set, x.answers, world.passMark)} />}
                    </div>
                  </Card>
                </li>);
            })}
          </ul>
          {hr && <AssignForm set={set} />}
          {seq !== null && a.canUndo(seq) && (
            <Button variant="quiet" size="s" onClick={() => a.takeBack(seq)}>
              {say("undo.last")}</Button>)}
          <span hidden>{nameOf(a.me)}</span>
        </div>
      </Card>
    </li>
  );
}

function AssignForm(p: { set: QSet }) {
  const { say, data, state, me, run } = useAssess();
  const [cand, setCand] = useState("");
  const [err, setErr] = useState(false);
  const go = (): void => {
    const op = { kind: "assign" as const, setId: p.set.id,
      candidateId: cand };
    const bad = refusal(state, op, me, state.role) !== null;
    setErr(bad);
    if (!bad && run(op, "set.assigned")) setCand("");
  };
  return (
    <div className={s.row}>
      <label className={s.field}>{say("set.assign")}
        <select className={s.select} value={cand}
          onChange={(e) => setCand(e.target.value)}>
          <option value="" disabled>-</option>
          {visible(data, state).map((v) => <option key={v.cand.id}
            value={v.cand.id}>{v.cand.name}</option>)}
        </select></label>
      <Button onClick={go}>{say("set.assignGo")}</Button>
      {err && <p className={s.error} role="alert">
        {say("set.assignBad")}</p>}
    </div>
  );
}

function AnswerForm(p: { set: QSet; assign: Assign }) {
  const { say, run } = useAssess();
  const [ans, setAns] = useState<Record<string, string[]>>({});
  const toggle = (q: Question, id: string, on: boolean): void => {
    const cur = ans[q.id] ?? [];
    setAns({ ...ans, [q.id]: q.multiple
      ? (on ? [...cur, id] : cur.filter((x) => x !== id)) : [id] });
  };
  return (
    <Card variant="flat" container pad="md">
      <div className={s.stack}>
        <SectionHeader level={3} title={say("set.enter")} />
        {p.set.questions.map((q, i) => (
          <fieldset key={q.id} className={s.question}>
            <legend className={s.text}>{i + 1}. {q.text}</legend>
            {q.options.map((o) => (
              <label key={o.id} className={s.choice}>
                <input type={q.multiple ? "checkbox" : "radio"}
                  name={`${p.assign.id}-${q.id}`}
                  checked={(ans[q.id] ?? []).includes(o.id)}
                  onChange={(e) => toggle(q, o.id, e.target.checked)} />
                {o.text}</label>))}
          </fieldset>))}
        <Button variant="primary" onClick={() => run({ kind: "answers",
          assignId: p.assign.id, answers: ans }, "set.entered")}>
          {say("set.enter")}</Button>
      </div>
    </Card>
  );
}

interface Draft { text: string; options: string[]; correct: number[];
  points: string; multiple: boolean }

const blank = (): Draft => ({ text: "", options: ["", "", ""],
  correct: [], points: "1", multiple: false });

const LETTERS = "abcdefgh";

function toQuestions(ds: readonly Draft[]): Question[] {
  return ds.map((d, i) => ({ id: `q${i + 1}`, text: d.text.trim(),
    multiple: d.multiple, points: Number(d.points),
    options: d.options.map((o, j) => ({ id: LETTERS[j]!, text: o.trim() })),
    correct: d.correct.map((j) => LETTERS[j]!) }));
}

function Builder() {
  const { say, state, me, run } = useAssess();
  const [title, setTitle] = useState("");
  const [qs, setQs] = useState<Draft[]>([blank()]);
  const [err, setErr] = useState(false);
  const patch = (i: number, d: Partial<Draft>): void =>
    setQs(qs.map((q, k) => k === i ? { ...q, ...d } : q));
  const save = (): void => {
    const questions = toQuestions(qs);
    const op = { kind: "set" as const, title: title.trim(), questions };
    const bad = setProblem(op.title, questions) !== null ||
      refusal(state, op, me, state.role) !== null;
    setErr(bad);
    if (!bad && run(op, "set.done")) {
      setTitle("");
      setQs([blank()]);
    }
  };
  return (
    <Card as="section" container pad="md">
      <div className={s.stack}>
        <label className={s.field}>{say("set.name")}
          <input className={`${s.input} ${s.wide}`} value={title}
            onChange={(e) => setTitle(e.target.value)} /></label>
        {qs.map((q, i) => (
          <fieldset key={i} className={s.question}>
            <legend className={s.h3}>{say("set.q", { n: i + 1 })}</legend>
            <input className={`${s.input} ${s.wide}`}
              aria-label={say("set.q", { n: i + 1 })} value={q.text}
              onChange={(e) => patch(i, { text: e.target.value })} />
            {q.options.map((o, j) => (
              <div key={j} className={s.row}>
                <input className={`${s.input} ${s.wide}`}
                  aria-label={say("set.opt", { n: j + 1 })} value={o}
                  onChange={(e) => patch(i, { options: q.options.map(
                    (x, m) => m === j ? e.target.value : x) })} />
                <label className={s.choice}>
                  <input type="checkbox" checked={q.correct.includes(j)}
                    onChange={(e) => patch(i, { correct: e.target.checked
                      ? (q.multiple ? [...q.correct, j] : [j])
                      : q.correct.filter((x) => x !== j) })} />
                  {say("set.correct")}</label>
              </div>))}
            <div className={s.row}>
              <label className={s.choice}>
                <input type="checkbox" checked={q.multiple}
                  onChange={(e) => patch(i, { multiple: e.target.checked,
                    correct: e.target.checked ? q.correct
                      : q.correct.slice(0, 1) })} />
                {say("set.multi")}</label>
              <label className={s.field}>{say("set.points")}
                <input className={s.input} inputMode="numeric"
                  value={q.points}
                  onChange={(e) => patch(i, { points: e.target.value })} />
              </label>
            </div>
          </fieldset>))}
        <div className={s.row}>
          <Button onClick={() => setQs([...qs, blank()])}>
            {say("set.addQ")}</Button>
          <Button variant="primary" onClick={save}>{say("set.save")}</Button>
          {err && <p className={s.error} role="alert">{say("set.bad")}</p>}
        </div>
      </div>
    </Card>
  );
}
