import { useState } from "react";
import type { OkrUnit } from "../demo/data/okr-types";
import { useLocale } from "../i18n/LocaleProvider";
import type { MessageKey } from "../i18n/t";
import b from "../ui/button.module.css";
import { PageHead } from "../ui/templates";
import { canCheckIn, canEditCompany, canPlanFor } from "./access";
import { useOkrDo } from "./actions";
import { suggestParents } from "./draft";
import { NotAvailable } from "./NotAvailable";
import type { Obj } from "./model";
import { Bar, KrRow, LEVEL_KEY, ObjectiveCard, objHref, okrHref,
  StatusMark, useName } from "./parts";
import { ancestors } from "./select";
import { useOkr } from "./store";
import s from "./okr.module.css";

/**
 * `#/okr/objective/<id>`: one objective: why, who owns it, how it
 * lines up (above and below), its key results and their weights.
 */
export function ObjectivePage(p: { id: string }) {
  const { t } = useLocale();
  const { view, viewer } = useOkr();
  const o = view.obj(p.id);
  if (o === undefined) return <NotAvailable />;
  const cycle = view.cycle(o.cycleId)!;
  const open = cycle.state === "open";
  const may = open && (o.level === "company" ? canEditCompany(viewer)
    : canPlanFor(viewer, o.level, o.ownerId));
  return (
    <section className={s.page} aria-labelledby="ob-h">
      <Head o={o} />
      <div className={s.split}>
        <div className={s.section}>
          <Progress o={o} />
          <section className={s.section} aria-labelledby="ob-k">
            <h2 id="ob-k" className={s.h2}>{t("swOkrOps.okrKeyResults")}</h2>
            <ul className={s.krs}>
              {o.krs.map((k) => <KrRow key={k.id} k={k} />)}
            </ul>
            {o.krs.length === 0 && <p className={s.muted}>
              {t("swOkrOps.okrObNoKr")}</p>}
          </section>
          {may && o.krs.length > 0 && <Weights o={o} />}
          {may && <AddKr o={o} />}
        </div>
        <div className={s.section}>
          <Lines o={o} may={may} />
        </div>
      </div>
      <Below o={o} />
    </section>
  );
}

function Head(p: { o: Obj }) {
  const { t } = useLocale();
  const { view } = useOkr();
  const name = useName();
  const o = p.o;
  return (
    <PageHead id="ob-h" title={o.title}
      lede={t("swOkrOps.okrObLede", { level: t(LEVEL_KEY[o.level]),
        owner: name(o.ownerId), why: o.why })}
      back={{ label: t("swOkrOps.okrObjectives"),
        href: okrHref("cycle", o.cycleId) }}
      badge={<StatusMark status={o.status} />}
      meta={<span className={s.meta}>{o.carriedFrom !== null
        ? t("swOkrOps.okrObCarried", { cycle: view.cycle(o.cycleId)!.label })
        : view.cycle(o.cycleId)!.label}</span>} />
  );
}

function Progress(p: { o: Obj }) {
  const { t } = useLocale();
  const o = p.o;
  const kids = useOkr().view.kids(o.id);
  return (
    <section className={s.section} aria-labelledby="ob-p">
      <h2 id="ob-p" className={s.h2}>{t("swOkrOps.okrProgress")}</h2>
      <p className={s.muted}>{t("swOkrOps.okrObMeasured")}</p>
      <Bar progress={o.progress} expected={o.expected}
        label={t("swOkrOps.okrObMeasuredLabel")} />
      {kids.length > 0 && (
        <>
          <p className={s.muted}>{t("swOkrOps.okrObAlignedNote",
            { n: kids.length })}</p>
          <Bar progress={o.rolled} label={t("swOkrOps.okrAlignedWork")} />
        </>)}
    </section>
  );
}

/** Above: where it lines up. Below: a suggestion, one tap to accept. */
function Lines(p: { o: Obj; may: boolean }) {
  const { t } = useLocale();
  const { view, d } = useOkr();
  const run = useOkrDo();
  const name = useName();
  const o = p.o;
  const up = ancestors(view, o);
  const sug = o.parentId === null && o.level !== "company" && p.may
    ? suggestParents(d, view, o) : [];
  return (
    <section className={s.section} aria-labelledby="ob-l">
      <h2 id="ob-l" className={s.h2}>{t("swOkrOps.okrObHowLines")}</h2>
      {up.length > 0 ? (
        <ol className={s.reasons}>
          {up.map((a) => <li key={a.id}><a href={objHref(a.id)}>{a.title}
          </a> ({t(LEVEL_KEY[a.level]).toLowerCase()}, {name(a.ownerId)})
          </li>)}
        </ol>
      ) : <p className={s.muted}>
        {o.level === "company" ? t("swOkrOps.okrObTop")
          : t("swOkrOps.okrObNotUnder")}</p>}
      {sug.length > 0 && (
        <div className={s.draft}>
          <strong>{t("swOkrOps.okrObSuggested")}</strong>
          {sug.map((x) => (
            <div key={x.id} className={s.row}>
              <span>{x.title} ({name(x.ownerId)})</span>
              <button type="button" className={`${b.btn} ${b.secondary}`}
                onClick={() => run({ kind: "align", objectiveId: o.id,
                  parentId: x.id }, t("swOkrOps.okrObLinedUp"))}>
                {t("swOkrOps.okrObLineUp")}</button>
            </div>))}
        </div>)}
      {o.contributors.length > 0 && (
        <p>{t("swOkrOps.okrObContributors",
          { names: o.contributors.map(name).join(", ") })}</p>)}
      {o.parentId !== null && p.may && (
        <button type="button" className={`${b.btn} ${b.quiet}`}
          onClick={() => run({ kind: "align", objectiveId: o.id,
            parentId: null }, t("swOkrOps.okrObTakenOut"))}>
          {t("swOkrOps.okrObTakeOut")}</button>)}
    </section>
  );
}

function Below(p: { o: Obj }) {
  const { t } = useLocale();
  const { view } = useOkr();
  const kids = view.kids(p.o.id);
  if (kids.length === 0) return null;
  return (
    <section className={s.section} aria-labelledby="ob-b">
      <h2 id="ob-b" className={s.h2}>{t("swOkrOps.okrObBelow")}</h2>
      <ul className={s.list}>
        {kids.map((o) => <ObjectiveCard key={o.id} o={o} compact />)}
      </ul>
    </section>
  );
}

function Weights(p: { o: Obj }) {
  const { t } = useLocale();
  const run = useOkrDo();
  const [w, setW] = useState<Record<string, string>>({});
  const changed = p.o.krs.filter((k) => w[k.id] !== undefined &&
    Number(w[k.id]) > 0 && Number(w[k.id]) !== k.weight);
  return (
    <section className={s.section} aria-labelledby="ob-w">
      <h2 id="ob-w" className={s.h2}>{t("swOkrOps.okrObWeights")}</h2>
      <p className={s.muted}>{t("swOkrOps.okrObWeightsNote")}</p>
      <div className={s.row}>
        {p.o.krs.map((k) => (
          <label key={k.id} className={s.field}>
            <span>{k.title}</span>
            <input className={s.input} inputMode="numeric"
              value={w[k.id] ?? String(k.weight)}
              onChange={(e) => setW({ ...w, [k.id]: e.target.value })} />
          </label>))}
      </div>
      <div className={s.row}>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          disabled={changed.length === 0}
          onClick={() => {
            for (const k of changed) {
              run({ kind: "weight", krId: k.id, weight: Number(w[k.id]) },
                t("swOkrOps.okrObWeightsSaved"));
            }
            setW({});
          }}>{t("swOkrOps.okrObSaveWeights")}</button>
      </div>
    </section>
  );
}

const UNITS: readonly [OkrUnit, MessageKey][] = [
  ["percent", "swOkrOps.okrObUnitPercent"],
  ["count", "swOkrOps.okrObUnitCount"],
  ["minutes", "swOkrOps.okrObUnitMinutes"],
  ["score", "swOkrOps.okrObUnitScore"]];

function AddKr(p: { o: Obj }) {
  const { t } = useLocale();
  const run = useOkrDo();
  const { viewer } = useOkr();
  const [title, setTitle] = useState("");
  const [unit, setUnit] = useState<OkrUnit>("percent");
  const [start, setStart] = useState("0");
  const [target, setTarget] = useState("100");
  const ok = title.trim() !== "" && !Number.isNaN(Number(start)) &&
    !Number.isNaN(Number(target)) && Number(start) !== Number(target);
  if (!canCheckIn(viewer, { ownerId: p.o.ownerId }, p.o)) return null;
  return (
    <form className={s.form} aria-label={t("swOkrOps.okrObAddKr")}
      onSubmit={(e) => {
        e.preventDefault();
        if (!ok) return;
        run({ kind: "kr", objectiveId: p.o.id, draft: { title: title.trim(),
          unit, direction: Number(target) < Number(start) ? "down" : "up",
          start: Number(start), target: Number(target), weight: 1,
          ownerId: p.o.ownerId, source: null,
          basis: t("swOkrOps.okrObTyped") } },
        t("swOkrOps.okrObKrAdded"));
        setTitle("");
      }}>
      <h2 className={s.h2}>{t("swOkrOps.okrObAddKr")}</h2>
      <label className={s.field}>
        <span>{t("swOkrOps.okrObMeasure")}</span>
        <input className={s.input} value={title}
          onChange={(e) => setTitle(e.target.value)} /></label>
      <div className={s.row}>
        <label className={s.field}>
          <span>{t("swOkrOps.okrObUnit")}</span>
          <select className={s.input} value={unit}
            onChange={(e) => setUnit(e.target.value as OkrUnit)}>
            {UNITS.map(([u, w]) => <option key={u} value={u}>{t(w)}
            </option>)}
          </select></label>
        <label className={s.field}>
          <span>{t("swOkrOps.okrObStarts")}</span>
          <input className={s.input} inputMode="decimal" value={start}
            onChange={(e) => setStart(e.target.value)} /></label>
        <label className={s.field}>
          <span>{t("swOkrOps.okrTarget")}</span>
          <input className={s.input} inputMode="decimal" value={target}
            onChange={(e) => setTarget(e.target.value)} /></label>
      </div>
      <div className={s.row}>
        <button type="submit" className={`${b.btn} ${b.secondary}`}
          disabled={!ok}>{t("swOkrOps.okrObAddKrBtn")}</button>
      </div>
    </form>
  );
}
