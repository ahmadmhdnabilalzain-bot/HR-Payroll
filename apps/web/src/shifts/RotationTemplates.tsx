import { useState } from "react";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { useLocale } from "../i18n/LocaleProvider";
import type { T } from "../i18n/t";
import b from "../ui/button.module.css";
import { StatusPill } from "../ui/templates";
import { useShiftsAct } from "./act";
import { doer, Ids } from "./ops";
import { cycleProblem } from "./rotation";
import { saveTplOps, tplAudit } from "./rotation-ops";
import { templatesOf, type TplView } from "./rotation-templates";
import s from "./shifts.module.css";
import { Card as KitCard } from "../ui/kit";

const PROBLEM = { short: "rot.pShort", long: "rot.pLong",
  "no-shift": "rot.pNoShift", "no-off": "rot.pNoOff",
  unknown: "rot.pUnknown" } as const;

/** One template: its name, its note and its cycle, day by day. */
function Card(p: { x: TplView; onClone(x: TplView): void;
  onRemove(x: TplView): void; may: boolean }) {
  const { data: d } = useDemo();
  const { t } = useLocale();
  const x = p.x;
  return (
    <li className={s.item}>
      <div className={s.itemHead}><strong>{x.name}</strong>
        <StatusPill tone="neutral">{x.builtin ? t("rot.builtin")
          : t("rot.yours")}</StatusPill></div>
      <span className={s.muted}>{x.note} {t("rot.cycleLen", {
        n: x.days.length })}</span>
      <div className={s.scroll}><table className={s.grid}>
        <caption className="visually-hidden">{x.name}</caption>
        <thead><tr>{x.days.map((_, i) => <th key={String(i)}
          scope="col">{i + 1}</th>)}</tr></thead>
        <tbody><tr>{x.days.map((c, i) => <td key={String(i)}>
          {c === null ? t("rot.off") : d.shifts.shifts.find((y) =>
            y.id === c)?.label ?? c}</td>)}</tr></tbody>
      </table></div>
      {p.may && (
        <div className={s.row}>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => p.onClone(x)}>{t("rot.clone")}</button>
          {!x.builtin && <button type="button" className={`${b.btn} ` +
            b.quiet} onClick={() => p.onRemove(x)}>{t("rot.remove")}
          </button>}
        </div>
      )}
    </li>
  );
}

const problemWord = (t: T, name: string, days: (string | null)[],
  known: string[]): string | null => {
  if (name.trim() === "") return t("rot.pNoName");
  const bad = cycleProblem(days, known);
  return bad === null ? null : t(PROBLEM[bad]);
};

/** Define a template, or change a clone before it is saved. */
function Editor(p: { seed: { name: string; note: string; days:
  (string | null)[]; from: string | null }; may: boolean;
  onDone(): void }) {
  const { data: d, state } = useDemo();
  const { t } = useLocale();
  const act = useShiftsAct();
  const me = personFor(d, state.role);
  const [name, setName] = useState(p.seed.name);
  const [note, setNote] = useState(p.seed.note);
  const [days, setDays] = useState<(string | null)[]>(p.seed.days);
  const known = d.shifts.shifts.map((x) => x.id);
  const bad = problemWord(t, name, days, known);
  const resize = (n: number): void => setDays(Array.from({ length: n },
    (_, i) => days[i] ?? null));
  const save = (): void => {
    const ids = new Ids(state.shifts.nextN);
    const made = saveTplOps(ids, doer(d, state.role, me), name.trim(),
      note.trim(), days, p.seed.from);
    act(made.ops, tplAudit(t, p.seed.from === null ? "saved" : "cloned",
      made.tpl.name, made.tpl.id), t("rot.toastSaved"));
    p.onDone();
  };
  if (!p.may) return null;
  return (
    <section className={s.section} aria-labelledby="rt-new">
      <h3 className={s.h2} id="rt-new">{p.seed.from === null
        ? t("rot.newTitle") : t("rot.cloneTitle")}</h3>
      <div className={s.form}>
        <label className={s.field}><span>{t("rot.fName")}</span>
          <input value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className={s.field}><span>{t("rot.fNote")}</span>
          <input value={note} onChange={(e) => setNote(e.target.value)} />
        </label>
        <label className={s.field}><span>{t("rot.fLength")}</span>
          <input type="number" min={2} max={28} value={days.length}
            onChange={(e) => resize(Math.min(28, Math.max(2,
              Number(e.target.value) || 2)))} /></label>
      </div>
      <KitCard pad="none" container>
        <ul className={s.list} aria-label={t("rot.fDays")}>
        {days.map((c, i) => (
          <li key={String(i)} className={s.row}>
            <label className={s.field}><span>{t("rot.dayN", { n: i + 1 })}
            </span>
              <select value={c ?? ""} onChange={(e) => setDays(days.map(
                (y, k) => k === i ? e.target.value || null : y))}>
                <option value="">{t("rot.off")}</option>
                {d.shifts.shifts.map((y) => <option key={y.id} value={y.id}>
                  {y.label}</option>)}</select></label>
          </li>
        ))}
      </ul></KitCard>
      {bad !== null && <p className={s.muted} role="status">{bad}</p>}
      <button type="button" className={`${b.btn} ${b.primary}`}
        disabled={bad !== null} onClick={save}>{t("rot.save")}</button>
    </section>
  );
}

/** The templates, and the form to define or clone one. */
export function RotationTemplates(p: { may: boolean }) {
  const { state } = useDemo();
  const { t } = useLocale();
  const act = useShiftsAct();
  const tpls = templatesOf(state.shifts, t);
  const blank = { name: "", note: "", days: [null, null] as (string | null)[],
    from: null as string | null };
  const [seed, setSeed] = useState(blank);
  const [n, setN] = useState(0);
  const clone = (x: TplView): void => {
    setSeed({ name: t("rot.copyOf", { name: x.name }), note: x.note,
      days: [...x.days], from: x.id });
    setN(n + 1);
  };
  return (
    <section className={s.section} aria-labelledby="rtl-h">
      <h2 className={s.h2} id="rtl-h">{t("rot.libTitle")}</h2>
      <p className={s.muted}>{t("rot.libLede")}</p>
      <KitCard pad="none" container><ul className={s.list}>
        {tpls.map((x) => <Card key={x.id} x={x} may={p.may} onClone={clone}
          onRemove={(y) => act([{ k: "pull", f: "tpls", id: y.id }],
            tplAudit(t, "removed", y.name, y.id), t("rot.toastRemoved"))} />)}
      </ul></KitCard>
      <Editor key={n} seed={seed} may={p.may} onDone={() => {
        setSeed(blank);
        setN(n + 1);
      }} />
    </section>
  );
}
