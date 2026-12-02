import { useState } from "react";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { DownloadDoc } from "../ui/DownloadDoc";
import { PageHead } from "../ui/templates";
import tpl from "../ui/templates/templates.module.css";
import { useToast } from "../ui/Toast";
import { Avatar, Card, SectionHeader } from "../ui/kit";
import { canReview } from "./access";
import { useOkrDo } from "./actions";
import { moved, nextCycle, reviewSummary, slipped, unfinished }
  from "./draft";
import { reviewDoc } from "./doc";
import { dayText } from "./fmt";
import { NotAvailable } from "./NotAvailable";
import { okrHref, useName } from "./parts";
import { KrItem } from "./Overview";
import { useOkr } from "./store";
import s from "./Overview.module.css";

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
    <section className={tpl.page} aria-labelledby="rv-h">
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
        <div className={`${s.main} ${s.body}`}>
          <KrList id="mv" title={t("swOkrOps.okrRvMoved")}
            ks={moved(view, cycle.id)} />
          <KrList id="sl" title={t("swOkrOps.okrRvSlipped")}
            ks={slipped(view, cycle.id)} />
        </div>
        <div className={s.side}>
          <Card pad="md" container>
            <form className={s.form} aria-label={t("swOkrOps.okrRvAria")}
              onSubmit={(e) => { e.preventDefault(); }}>
              <label className={s.field}>
                <span>{t("swOkrOps.okrRvSummary")}</span>
                <textarea className={`${s.input} ${s.area}`} value={summary}
                  disabled={closed}
                  onChange={(e) => setSummary(e.target.value)} /></label>
              <label className={s.field}>
                <span>{t("swOkrOps.okrRvDecisions")}</span>
                <textarea className={`${s.input} ${s.area}`}
                  value={decisions} disabled={closed}
                  onChange={(e) => setDecisions(e.target.value)} /></label>
              <div className={s.actions}>
                {!closed && (
                  <button type="button" className={`${b.btn} ${b.secondary}`}
                    onClick={() => run({ kind: "review", cycleId: cycle.id,
                      summary: summary.trim(), decisions: lines },
                    t("swOkrOps.okrRvSaved"))}>
                    {t("swOkrOps.okrRvSave")}</button>)}
                {saved !== null && <span className={`${s.meta} ${s.savedBy}`}>
                  <Avatar id={saved.byId} name={name(saved.byId)}
                    size={24} />
                  {t("swOkrOps.okrRvSavedBy", { name: name(saved.byId),
                    day: dayText(saved.on) })}</span>}
              </div>
            </form>
          </Card>
        </div>
      </div>
      <Card as="section" labelledBy="rv-c" pad="md" container>
        <SectionHeader level={2} id="rv-c"
          title={t("swOkrOps.okrRvCarryHead")} />
        {left.length === 0 ? <p className={s.muted}>
          {t("swOkrOps.okrRvAllDone")}</p> : (
          <>
            <ul className={s.rows}>
              {left.map((k) => <KrItem key={k.id} k={k}
                showObjective={view.obj(k.objectiveId)} />)}
            </ul>
            <p className={s.muted}>{next === undefined
              ? t("swOkrOps.okrRvNoLater")
              : t("swOkrOps.okrRvCarriedOf", { done: left.length -
                todo.length, total: left.length, cycle: next.label })}</p>
            {next !== undefined && (
              <div className={s.actions}>
                <button type="button" className={`${b.btn} ${b.primary}`}
                  disabled={todo.length === 0 || viewer.readOnly}
                  onClick={carryAll}>
                  {t("swOkrOps.okrRvCarryBtn", { n: todo.length,
                    cycle: next.label })}</button>
              </div>)}
          </>)}
      </Card>
      <Card as="section" labelledBy="rv-x" pad="md" container>
        <SectionHeader level={2} id="rv-x"
          title={t("swOkrOps.okrRvCloseHead")} />
        {closed ? (
          <div className={s.actions}>
            <span>{t("swOkrOps.okrRvIsClosed", { cycle: cycle.label })}</span>
            {cycle.closeSeq !== null && (
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={() => dispatch({ type: "okr-unlog",
                  seq: cycle.closeSeq! })}>
                {t("swOkrOps.okrRvTakeBack")}</button>)}
          </div>
        ) : (
          <div className={s.actions}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              disabled={saved === null}
              onClick={() => run({ kind: "close", cycleId: cycle.id },
                t("swOkrOps.okrRvClosedToast", { cycle: cycle.label }))}>
              {t("swOkrOps.okrRvSignOff", { cycle: cycle.label })}
            </button>
            {saved === null && <span className={s.muted}>
              {t("swOkrOps.okrRvSaveFirst")}</span>}
          </div>)}
      </Card>
    </section>
  );
}

function KrList(p: { id: string; title: string;
  ks: ReturnType<typeof moved> }) {
  const { t } = useLocale();
  const { view } = useOkr();
  return (
    <Card as="section" labelledBy={`rv-${p.id}`} pad="md" container>
      <SectionHeader level={2} id={`rv-${p.id}`} title={p.title} />
      {p.ks.length === 0 ? <p className={s.muted}>
        {t("swOkrOps.okrRvNothing")}</p> : (
        <ul className={s.rows}>
          {p.ks.map((k) => <KrItem key={k.id} k={k}
            showObjective={view.obj(k.objectiveId)} />)}
        </ul>)}
    </Card>
  );
}
