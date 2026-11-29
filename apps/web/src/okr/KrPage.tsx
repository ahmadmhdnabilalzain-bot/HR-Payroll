import { useState } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { useMaskText } from "../ui/mask";
import b from "../ui/button.module.css";
import { PageHead } from "../ui/templates";
import { useToast } from "../ui/Toast";
import { canCheckIn, canNudge } from "./access";
import { useOkrDo } from "./actions";
import { CheckInForm } from "./CheckInForm";
import { agoText, dayText, fmtValue, metricLine } from "./fmt";
import { NotAvailable } from "./NotAvailable";
import type { Kr } from "./model";
import { Bar, ConfMark, objHref, okrHref, StatusMark, useName }
  from "./parts";
import { initiativesOf, useOkr, type Initiative } from "./store";
import { addDays } from "./dates";
import s from "./okr.module.css";

/**
 * `#/okr/kr/<id>`: one key result. What it measures and where it
 * stands, why it is at risk (in words, with the numbers), the check-in
 * in place, the tasks attached to it, and its history on the side.
 */
export function KrPage(p: { id: string }) {
  const { view, viewer } = useOkr();
  const k = view.kr(p.id);
  const o = k === undefined ? undefined : view.obj(k.objectiveId);
  if (k === undefined || o === undefined) return <NotAvailable />;
  const closed = view.cycle(k.cycleId)?.state === "closed";
  const mine = canCheckIn(viewer, k, o);
  return (
    <section className={s.page} aria-labelledby="kr-h">
      <Head k={k} />
      <div className={s.split}>
        <div className={s.section}>
          <Facts k={k} />
          {mine && !closed && (
            <section className={s.section} aria-labelledby="kr-ci">
              <h2 id="kr-ci" className={s.h2}>Check in</h2>
              <CheckInForm k={k} />
            </section>)}
          {closed && <p className={s.muted}>This cycle is closed: the
            result is final.</p>}
          <Tasks k={k} may={mine && !closed} />
        </div>
        <History k={k} may={mine} />
      </div>
    </section>
  );
}

function Head(p: { k: Kr }) {
  const mask = useMaskText();
  const { view, viewer } = useOkr();
  const run = useOkrDo();
  const name = useName();
  const o = view.obj(p.k.objectiveId)!;
  const nudge = canNudge(viewer, p.k.ownerId) &&
    p.k.status !== "done" && p.k.status !== "short";
  return (
    <PageHead id="kr-h" title={mask(p.k.title)}
      lede={`${name(p.k.ownerId)}. In the objective: ${o.title}.`}
      back={{ label: "Objective", href: objHref(o.id) }}
      badge={<StatusMark status={p.k.status} />}
      actions={nudge ? (
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => run({ kind: "nudge", krId: p.k.id,
            toId: p.k.ownerId }, `Nudge sent to ${name(p.k.ownerId)}.`)}>
          Nudge {name(p.k.ownerId)}</button>) : undefined} />
  );
}

function Facts(p: { k: Kr }) {
  const mask = useMaskText();
  const { d } = useOkr();
  const { state } = useDemo();
  const k = p.k;
  return (
    <section className={s.section} aria-labelledby="kr-f">
      <h2 id="kr-f" className={s.h2}>Where it stands</h2>
      <Bar progress={k.progress} expected={k.status === "short"
        ? undefined : k.expected} label={k.title} />
      <p>{mask(metricLine(k))}.</p>
      {k.reasons.length > 0 && (
        <div>
          <p><strong>Why it is at risk</strong></p>
          <ul className={s.reasons}>
            {k.reasonTexts.map((t) => <li key={t}>{t}</li>)}
          </ul>
        </div>)}
      {k.confidence !== null && (
        <p>The owner reports: <ConfMark c={k.confidence} />.</p>)}
      {k.source !== null && (
        <p className={s.muted}>From {d.okr.sourceName(k.source)}, as at{" "}
          {dayText(d.people.asOf)}. It updates by itself and cannot be
          typed over.
          {k.source.kind === "goal" && (state.role === "hr" ||
            state.role === "gm") && (
            <>{" "}<a href={hrefOf("people", "growth", "goals")}>Open
              Goals and KPIs</a>.</>)}</p>)}
      {k.carriedFrom !== null && (
        <p className={s.muted}>Carried over from the last quarter; it
          starts from where it stopped.</p>)}
    </section>
  );
}

const DUE: readonly (readonly [number, string])[] = [[7, "In a week"],
  [14, "In two weeks"], [30, "In a month"]];

function Tasks(p: { k: Kr; may: boolean }) {
  const { view, d, s: st, viewer } = useOkr();
  const { dispatch } = useDemo();
  const toast = useToast();
  const name = useName();
  const o = view.obj(p.k.objectiveId)!;
  const list = initiativesOf(view, st, p.k.id);
  const people = [...new Set([p.k.ownerId, ...o.contributors])];
  const [title, setTitle] = useState("");
  const [who, setWho] = useState(p.k.ownerId);
  const [days, setDays] = useState(14);
  const on = d.people.asOf;
  const add = (): void => {
    const by = viewer.me;
    dispatch({ type: "task-assign", draft: { title: title.trim(),
      assigneeId: who, assignerId: by, dueDate: addDays(on, days),
      linkedTo: { type: "goal", id: p.k.id }, createdBy: by,
      createdOn: on, note: "" } });
    toast.show(`Task given to ${name(who)}.`);
    setTitle("");
  };
  return (
    <section className={s.section} aria-labelledby="kr-t">
      <h2 id="kr-t" className={s.h2}>Tasks that move it</h2>
      {list.length === 0 && <p className={s.muted}>No task is attached
        yet.</p>}
      <ul className={s.list}>
        {list.map((x) => <TaskRow key={x.id} x={x} may={p.may} />)}
      </ul>
      {p.may && (
        <form className={s.form} aria-label="Attach a task"
          onSubmit={(e) => { e.preventDefault();
            if (title.trim() !== "") add(); }}>
          <label className={s.field}><span>New task</span>
            <input className={s.input} value={title}
              onChange={(e) => setTitle(e.target.value)} /></label>
          <div className={s.row}>
            <label className={s.field}><span>Given to</span>
              <select className={s.input} value={who}
                onChange={(e) => setWho(e.target.value)}>
                {people.map((id) => <option key={id} value={id}>
                  {name(id)}</option>)}
              </select></label>
            <label className={s.field}><span>Due</span>
              <select className={s.input} value={days}
                onChange={(e) => setDays(Number(e.target.value))}>
                {DUE.map(([n, w]) => <option key={n} value={n}>{w}
                </option>)}
              </select></label>
          </div>
          <div className={s.row}>
            <button type="submit" className={`${b.btn} ${b.secondary}`}
              disabled={title.trim() === ""}>Attach the task</button>
          </div>
        </form>)}
    </section>
  );
}

function TaskRow(p: { x: Initiative; may: boolean }) {
  const { dispatch, data } = useDemo();
  const { viewer } = useOkr();
  const name = useName();
  const toast = useToast();
  const x = p.x;
  const on = data.people.asOf;
  const by = viewer.me;
  const mark = (): void => {
    dispatch(x.made ? { type: "task-mark-done", id: x.id, by, on }
      : { type: "task-done", id: x.id });
    toast.show(`Marked done: ${x.title}`, () => dispatch(x.made
      ? { type: "task-reopen", id: x.id }
      : { type: "task-undone", id: x.id }));
  };
  return (
    <li className={s.draft}>
      <span>{x.title}</span>
      <span className={s.meta}>{name(x.ownerId)}, due {dayText(x.dueDate)}
        {x.done ? ", done" : ""}</span>
      {!x.done && p.may && (
        <span><button type="button" className={`${b.btn} ${b.quiet}`}
          onClick={mark}>Mark done</button></span>)}
    </li>
  );
}

function History(p: { k: Kr; may: boolean }) {
  const { dispatch } = useDemo();
  const name = useName();
  const mask = useMaskText();
  return (
    <aside className={s.section} aria-labelledby="kr-h2">
      <h2 id="kr-h2" className={s.h2}>History</h2>
      {p.k.checkIns.length === 0 && <p className={s.muted}>No check-in
        yet.</p>}
      <ol className={s.history}>
        {p.k.checkIns.map((c) => (
          <li key={c.id} className={s.historyItem}>
            <span>{dayText(c.on)}, {name(c.byId)}</span>
            <span>{c.value === null ? "Comment only" : mask(fmtValue(
              p.k.unit, c.value))} <ConfMark c={c.confidence} /></span>
            {c.comment !== "" && <span>{mask(c.comment)}</span>}
            {c.seq !== null && p.may && (
              <span><button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={() => dispatch({ type: "okr-unlog",
                  seq: c.seq! })}>Take back</button></span>)}
          </li>
        ))}
      </ol>
      <p className={s.muted}>Last check-in {agoText(p.k.daysSince)}.{" "}
        <a href={okrHref("checkins")}>All my check-ins</a></p>
    </aside>
  );
}
