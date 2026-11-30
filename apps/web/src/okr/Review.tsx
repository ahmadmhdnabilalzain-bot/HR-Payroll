import { useState } from "react";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { DownloadDoc } from "../ui/DownloadDoc";
import { PageHead } from "../ui/templates";
import { useToast } from "../ui/Toast";
import { canReview } from "./access";
import { useOkrDo } from "./actions";
import { moved, nextCycle, reviewSummary, slipped, unfinished }
  from "./draft";
import { reviewDoc } from "./doc";
import { dayText } from "./fmt";
import { NotAvailable } from "./NotAvailable";
import { KrRow, okrHref, useName } from "./parts";
import { useOkr } from "./store";
import s from "./okr.module.css";

const roleWord = { hr: "HR manager", gm: "General manager",
  manager: "Line manager", employee: "Employee", it: "IT manager" };

/**
 * `#/okr/review/<cycle>`: the quarterly ritual in one page. What moved,
 * what slipped, a summary drafted from the numbers for the manager to
 * edit, the decisions, the unfinished key results carried over in one
 * tap, and the closing of the cycle (signed off, and it can be taken
 * back). Nothing is closed before a review is saved.
 */
export function Review(p: { cycleId: string }) {
  const { t } = useLocale();
  const { view, viewer, d } = useOkr();
  const { dispatch, state } = useDemo();
  const run = useOkrDo();
  const toast = useToast();
  const name = useName();
  const cycle = view.cycle(p.cycleId);
  const saved = view.reviews.find((r) => r.cycleId === p.cycleId) ?? null;
  const draft = cycle === undefined ? "" : reviewSummary(d, view, cycle);
  const [summary, setSummary] = useState(saved?.summary ?? draft);
  const [decisions, setDecisions] = useState(
    (saved?.decisions ?? []).join("\n"));
  if (cycle === undefined || !canReview(viewer)) return <NotAvailable />;
  const next = nextCycle(view, cycle);
  const left = unfinished(view, cycle.id);
  const todo = left.filter((k) => !view.kr(`${k.id}@${next?.id ?? ""}`));
  const closed = cycle.state === "closed";
  const lines = decisions.split("\n").map((x) => x.trim())
    .filter((x) => x !== "");
  const carryAll = (): void => {
    if (next === undefined) return;
    const first = state.nextOkr;
    for (const k of todo) {
      dispatch({ type: "okr-log", event: { kind: "carry", krId: k.id,
        toCycleId: next.id, by: viewer.me, on: view.asOf } });
    }
    toast.show(t("swOkrOps.okrRvCarriedToast", { n: todo.length,
      cycle: next.label }),
      () => todo.forEach((_, i) => dispatch({ type: "okr-unlog",
        seq: first + i })));
  };
  return (
    <section className={s.page} aria-labelledby="rv-h">
      <PageHead id="rv-h"
        state={{ word: cycle.state === "open" ? t("swW2C.ovOpen")
          : t("swW2C.ovClosed") }}
        title={t("swOkrOps.okrRvTitle", { cycle: cycle.label })}
        lede={t("swOkrOps.okrRvLede")}
        back={{ label: t("swOkrOps.okrObjectives"),
          href: okrHref("cycle", cycle.id) }}
        actions={<DownloadDoc doc={() => reviewDoc(view, cycle, name, saved,
          roleWord[viewer.role])} filename={`okr-review-${cycle.id}`} />} />
      <div className={s.split}>
        <div className={s.section}>
          <List id="mv" title={t("swOkrOps.okrRvMoved")}
            ks={moved(view, cycle.id)} />
          <List id="sl" title={t("swOkrOps.okrRvSlipped")}
            ks={slipped(view, cycle.id)} />
        </div>
        <div className={s.section}>
          <form className={s.form} aria-label={t("swOkrOps.okrRvAria")}
            onSubmit={(e) => { e.preventDefault(); }}>
            <label className={s.field}>
              <span>{t("swOkrOps.okrRvSummary")}</span>
              <textarea className={`${s.input} ${s.area}`} value={summary}
                disabled={closed}
                onChange={(e) => setSummary(e.target.value)} /></label>
            <label className={s.field}>
              <span>{t("swOkrOps.okrRvDecisions")}</span>
              <textarea className={`${s.input} ${s.area}`} value={decisions}
                disabled={closed}
                onChange={(e) => setDecisions(e.target.value)} /></label>
            <div className={s.row}>
              {!closed && (
                <button type="button" className={`${b.btn} ${b.secondary}`}
                  onClick={() => run({ kind: "review", cycleId: cycle.id,
                    summary: summary.trim(), decisions: lines },
                  t("swOkrOps.okrRvSaved"))}>
                  {t("swOkrOps.okrRvSave")}</button>)}
              {saved !== null && <span className={s.meta}>
                {t("swOkrOps.okrRvSavedBy", { name: name(saved.byId),
                  day: dayText(saved.on) })}</span>}
            </div>
          </form>
        </div>
      </div>
      <section className={s.section} aria-labelledby="rv-c">
        <h2 id="rv-c" className={s.h2}>{t("swOkrOps.okrRvCarryHead")}</h2>
        {left.length === 0 ? <p className={s.muted}>
          {t("swOkrOps.okrRvAllDone")}</p> : (
          <>
            <ul className={s.krs}>
              {left.map((k) => <KrRow key={k.id} k={k}
                showObjective={view.obj(k.objectiveId)} />)}
            </ul>
            <p className={s.muted}>{next === undefined
              ? t("swOkrOps.okrRvNoLater")
              : t("swOkrOps.okrRvCarriedOf", { done: left.length -
                todo.length, total: left.length, cycle: next.label })}</p>
            {next !== undefined && (
              <div className={s.row}>
                <button type="button" className={`${b.btn} ${b.primary}`}
                  disabled={todo.length === 0 || viewer.readOnly}
                  onClick={carryAll}>
                  {t("swOkrOps.okrRvCarryBtn", { n: todo.length,
                    cycle: next.label })}</button>
              </div>)}
          </>)}
      </section>
      <section className={s.section} aria-labelledby="rv-x">
        <h2 id="rv-x" className={s.h2}>{t("swOkrOps.okrRvCloseHead")}</h2>
        {closed ? (
          <div className={s.row}>
            <span>{t("swOkrOps.okrRvIsClosed", { cycle: cycle.label })}</span>
            {cycle.closeSeq !== null && (
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={() => dispatch({ type: "okr-unlog",
                  seq: cycle.closeSeq! })}>
                {t("swOkrOps.okrRvTakeBack")}</button>)}
          </div>
        ) : (
          <div className={s.row}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              disabled={saved === null}
              onClick={() => run({ kind: "close", cycleId: cycle.id },
                t("swOkrOps.okrRvClosedToast", { cycle: cycle.label }))}>
              {t("swOkrOps.okrRvSignOff", { cycle: cycle.label })}
            </button>
            {saved === null && <span className={s.muted}>
              {t("swOkrOps.okrRvSaveFirst")}</span>}
          </div>)}
      </section>
    </section>
  );
}

function List(p: { id: string; title: string; ks: ReturnType<typeof moved> }) {
  const { t } = useLocale();
  const { view } = useOkr();
  return (
    <section className={s.section} aria-labelledby={`rv-${p.id}`}>
      <h2 id={`rv-${p.id}`} className={s.h2}>{p.title}</h2>
      {p.ks.length === 0 ? <p className={s.muted}>
        {t("swOkrOps.okrRvNothing")}</p> : (
        <ul className={s.krs}>
          {p.ks.map((k) => <KrRow key={k.id} k={k}
            showObjective={view.obj(k.objectiveId)} />)}
        </ul>)}
    </section>
  );
}
