import { useState } from "react";
import { hrefOf } from "../demo/route";
import type { MessageKey } from "../i18n/t";
import { useLocale } from "../i18n/LocaleProvider";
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
  const { t } = useLocale();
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
              <h2 id="kr-ci" className={s.h2}>{t("swOkrOps.okrKrCheckIn")}</h2>
              <CheckInForm k={k} />
            </section>)}
          {closed && <p className={s.muted}>
            {t("swOkrOps.okrKrClosed")}</p>}
          <Tasks k={k} may={mine && !closed} />
        </div>
        <History k={k} may={mine} />
      </div>
    </section>
  );
}

function Head(p: { k: Kr }) {
  const { t } = useLocale();
  const mask = useMaskText();
  const { view, viewer } = useOkr();
  const run = useOkrDo();
  const name = useName();
  const o = view.obj(p.k.objectiveId)!;
  const nudge = canNudge(viewer, p.k.ownerId) &&
    p.k.status !== "done" && p.k.status !== "short";
  return (
    <PageHead id="kr-h" title={mask(p.k.title)}
      lede={t("swOkrOps.okrKrLede", { owner: name(p.k.ownerId),
        objective: o.title })}
      back={{ label: t("swOkrOps.okrObjective"), href: objHref(o.id) }}
      badge={<StatusMark status={p.k.status} />}
      actions={nudge ? (
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => run({ kind: "nudge", krId: p.k.id,
            toId: p.k.ownerId }, t("swOkrOps.okrKrNudgeSent",
            { name: name(p.k.ownerId) }))}>
          {t("swOkrOps.okrKrNudge", { name: name(p.k.ownerId) })}
        </button>) : undefined} />
  );
}

function Facts(p: { k: Kr }) {
  const { t } = useLocale();
  const mask = useMaskText();
  const { d } = useOkr();
  const { state } = useDemo();
  const k = p.k;
  return (
    <section className={s.section} aria-labelledby="kr-f">
      <h2 id="kr-f" className={s.h2}>{t("swOkrOps.okrKrStands")}</h2>
      <Bar progress={k.progress} expected={k.status === "short"
        ? undefined : k.expected} label={k.title} />
      <p>{mask(metricLine(k))}.</p>
      {k.reasons.length > 0 && (
        <div>
          <p><strong>{t("swOkrOps.okrKrWhyRisk")}</strong></p>
          <ul className={s.reasons}>
            {k.reasonTexts.map((x) => <li key={x}>{x}</li>)}
          </ul>
        </div>)}
      {k.confidence !== null && (
        <p>{t("swOkrOps.okrKrReports")} <ConfMark c={k.confidence} />.</p>)}
      {k.source !== null && (
        <p className={s.muted}>{t("swOkrOps.okrKrFrom", {
          source: d.okr.sourceName(k.source), day: dayText(d.people.asOf) })}
          {k.source.kind === "goal" && (state.role === "hr" ||
            state.role === "gm") && (
            <>{" "}<a href={hrefOf("people", "growth", "goals")}>
              {t("swOkrOps.okrKrOpenGoals")}</a>.</>)}</p>)}
      {k.carriedFrom !== null && (
        <p className={s.muted}>{t("swOkrOps.okrKrCarried")}</p>)}
    </section>
  );
}

const DUE: readonly (readonly [number, MessageKey])[] = [
  [7, "swOkrOps.okrKrDue7"], [14, "swOkrOps.okrKrDue14"],
  [30, "swOkrOps.okrKrDue30"]];

function Tasks(p: { k: Kr; may: boolean }) {
  const { t } = useLocale();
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
    toast.show(t("swOkrOps.okrKrTaskGiven", { name: name(who) }));
    setTitle("");
  };
  return (
    <section className={s.section} aria-labelledby="kr-t">
      <h2 id="kr-t" className={s.h2}>{t("swOkrOps.okrKrTasksHead")}</h2>
      {list.length === 0 && <p className={s.muted}>
        {t("swOkrOps.okrKrNoTask")}</p>}
      <ul className={s.list}>
        {list.map((x) => <TaskRow key={x.id} x={x} may={p.may} />)}
      </ul>
      {p.may && (
        <form className={s.form} aria-label={t("swOkrOps.okrKrAttach")}
          onSubmit={(e) => { e.preventDefault();
            if (title.trim() !== "") add(); }}>
          <label className={s.field}>
            <span>{t("swOkrOps.okrKrNewTask")}</span>
            <input className={s.input} value={title}
              onChange={(e) => setTitle(e.target.value)} /></label>
          <div className={s.row}>
            <label className={s.field}>
              <span>{t("swOkrOps.okrKrGivenTo")}</span>
              <select className={s.input} value={who}
                onChange={(e) => setWho(e.target.value)}>
                {people.map((id) => <option key={id} value={id}>
                  {name(id)}</option>)}
              </select></label>
            <label className={s.field}>
              <span>{t("swOkrOps.okrKrDue")}</span>
              <select className={s.input} value={days}
                onChange={(e) => setDays(Number(e.target.value))}>
                {DUE.map(([n, w]) => <option key={n} value={n}>{t(w)}
                </option>)}
              </select></label>
          </div>
          <div className={s.row}>
            <button type="submit" className={`${b.btn} ${b.secondary}`}
              disabled={title.trim() === ""}>
              {t("swOkrOps.okrKrAttachBtn")}</button>
          </div>
        </form>)}
    </section>
  );
}

function TaskRow(p: { x: Initiative; may: boolean }) {
  const { t } = useLocale();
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
    toast.show(t("swOkrOps.okrKrMarked", { title: x.title }), () =>
      dispatch(x.made
      ? { type: "task-reopen", id: x.id }
      : { type: "task-undone", id: x.id }));
  };
  return (
    <li className={s.draft}>
      <span>{x.title}</span>
      <span className={s.meta}>{t(x.done ? "swOkrOps.okrKrTaskMetaDone"
        : "swOkrOps.okrKrTaskMeta", { name: name(x.ownerId),
        day: dayText(x.dueDate) })}</span>
      {!x.done && p.may && (
        <span><button type="button" className={`${b.btn} ${b.quiet}`}
          onClick={mark}>{t("swOkrOps.okrKrMarkDone")}</button></span>)}
    </li>
  );
}

function History(p: { k: Kr; may: boolean }) {
  const { t } = useLocale();
  const { dispatch } = useDemo();
  const name = useName();
  const mask = useMaskText();
  return (
    <aside className={s.section} aria-labelledby="kr-h2">
      <h2 id="kr-h2" className={s.h2}>{t("swOkrOps.okrKrHistory")}</h2>
      {p.k.checkIns.length === 0 && <p className={s.muted}>
        {t("swOkrOps.okrKrNoCheckIn")}</p>}
      <ol className={s.history}>
        {p.k.checkIns.map((c) => (
          <li key={c.id} className={s.historyItem}>
            <span>{dayText(c.on)}, {name(c.byId)}</span>
            <span>{c.value === null ? t("swOkrOps.okrKrCommentOnly")
              : mask(fmtValue(
              p.k.unit, c.value))} <ConfMark c={c.confidence} /></span>
            {c.comment !== "" && <span>{mask(c.comment)}</span>}
            {c.seq !== null && p.may && (
              <span><button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={() => dispatch({ type: "okr-unlog",
                  seq: c.seq! })}>
                {t("swOkrOps.okrKrTakeBack")}</button></span>)}
          </li>
        ))}
      </ol>
      <p className={s.muted}>{t("swOkrOps.okrKrLastCheckIn",
        { ago: agoText(p.k.daysSince) })}{" "}
        <a href={okrHref("checkins")}>{t("swOkrOps.okrKrAllMine")}</a></p>
    </aside>
  );
}
