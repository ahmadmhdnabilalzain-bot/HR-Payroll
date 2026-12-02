import { useState } from "react";
import { useDemo } from "../../demo/state";
import { personFor } from "../../demo/time-off";
import { useLocale } from "../../i18n/LocaleProvider";
import { Button } from "../../ui/Button";
import { Card } from "../../ui/kit";
import { Empty, PageHead } from "../../ui/templates";
import t from "../../ui/templates/templates.module.css";
import css from "./values.module.css";
import type { Pair } from "../switches/words";
import { ValueCard } from "./List";
import { nameBlank, type ValueDef } from "./state";
import { pick, W } from "./words";

/** The values being typed: `id` null for a new value. */
interface Draft {
  id: string | null;
  name: Pair;
  description: Pair;
  behaviours: Pair[];
}

const BLANK: Pair = { en: "", ar: "" };
const NEW: Draft = { id: null, name: BLANK, description: BLANK,
  behaviours: [] };

/**
 * `#/perf-values/manage`: HR and the General manager list, add, edit and
 * remove the values. Each change is one audit line and is checked again
 * by the reducer. Removing a value keeps the feedback that names it.
 */
export function Manage() {
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [bad, setBad] = useState(false);
  const may = !state.readOnly;
  const by = personFor(data, state.role);
  const at = data.people.asOf;

  const open = (v: ValueDef | null): void => {
    setBad(false);
    setDraft(v === null ? NEW : { id: v.id, name: v.name,
      description: v.description, behaviours: v.behaviours });
  };
  const remove = (v: ValueDef): void => {
    dispatch({ type: "val-remove", id: v.id, by, role: state.role, at });
    if (draft?.id === v.id) setDraft(null);
  };
  const save = (): void => {
    if (draft === null) return;
    if (nameBlank(draft.name)) { setBad(true); return; }
    dispatch({ type: "val-save", id: draft.id, name: draft.name,
      description: draft.description, behaviours: draft.behaviours, by,
      role: state.role, at });
    setDraft(null);
    setBad(false);
  };
  const patch = (fn: (d: Draft) => Draft): void =>
    setDraft((d) => (d === null ? d : fn(d)));

  return (
    <div className={t.page}>
      <PageHead title={pick(W.manage, lang)} lede={pick(W.lede, lang)} />
      {!may && <p className={css.muted}>{pick(W.readOnly, lang)}</p>}
      {state.perfValues.length === 0 ? (
        <Empty title={pick(W.empty, lang)} why={pick(W.emptyWhy, lang)} />
      ) : (
        <ul className={css.list} aria-label={pick(W.manage, lang)}>
          {state.perfValues.map((v) => (
            <ValueCard key={v.id} v={v} actions={may && (
              <div className={css.row}>
                <Button variant="quiet" onClick={() => open(v)}>
                  {pick(W.edit, lang)}</Button>
                <Button variant="quiet" onClick={() => remove(v)}>
                  {pick(W.remove, lang)}</Button>
              </div>)} />
          ))}
        </ul>
      )}
      {may && state.perfValues.length > 0 && (
        <p className={css.muted}>{pick(W.removeNote, lang)}</p>
      )}
      {may && draft === null && (
        <Button variant="primary" onClick={() => open(null)}>
          {pick(W.add, lang)}</Button>
      )}
      {may && draft !== null && (
        <Card as="section" pad="md" labelledBy="val-form" container>
          <h2 id="val-form" className={css.h2}>
            {pick(draft.id === null ? W.formAdd : W.formEdit, lang)}</h2>
          <div className={css.row}>
            <label className={css.field}>{pick(W.nameEn, lang)}
              <input className={`${css.input} ${css.wide}`}
                value={draft.name.en} onChange={(e) => patch((d) => ({
                  ...d, name: { ...d.name, en: e.target.value } }))} />
            </label>
            <label className={css.field}>{pick(W.nameAr, lang)}
              <input className={`${css.input} ${css.wide}`} dir="rtl"
                value={draft.name.ar} onChange={(e) => patch((d) => ({
                  ...d, name: { ...d.name, ar: e.target.value } }))} />
            </label>
          </div>
          <div className={css.row}>
            <label className={css.field}>{pick(W.descEn, lang)}
              <input className={`${css.input} ${css.wide}`}
                value={draft.description.en} onChange={(e) => patch((d) => ({
                  ...d, description: { ...d.description,
                    en: e.target.value } }))} />
            </label>
            <label className={css.field}>{pick(W.descAr, lang)}
              <input className={`${css.input} ${css.wide}`} dir="rtl"
                value={draft.description.ar} onChange={(e) => patch((d) => ({
                  ...d, description: { ...d.description,
                    ar: e.target.value } }))} />
            </label>
          </div>
          {draft.behaviours.map((b, i) => (
            <div className={css.row} key={i}>
              <label className={css.field}>{pick(W.behEn, lang)}
                <input className={`${css.input} ${css.wide}`} value={b.en}
                  onChange={(e) => patch((d) => ({ ...d,
                    behaviours: d.behaviours.map((x, j) => j === i
                      ? { ...x, en: e.target.value } : x) }))} />
              </label>
              <label className={css.field}>{pick(W.behAr, lang)}
                <input className={`${css.input} ${css.wide}`} dir="rtl"
                  value={b.ar} onChange={(e) => patch((d) => ({ ...d,
                    behaviours: d.behaviours.map((x, j) => j === i
                      ? { ...x, ar: e.target.value } : x) }))} />
              </label>
              <Button variant="quiet" onClick={() => patch((d) => ({ ...d,
                behaviours: d.behaviours.filter((_, j) => j !== i) }))}>
                {pick(W.removeBehaviour, lang)}</Button>
            </div>
          ))}
          <div className={css.row}>
            <Button variant="secondary" onClick={() => patch((d) => ({ ...d,
              behaviours: [...d.behaviours, { en: "", ar: "" }] }))}>
              {pick(W.addBehaviour, lang)}</Button>
            <Button variant="primary" onClick={save}>
              {pick(W.save, lang)}</Button>
            <Button variant="quiet" onClick={() => { setDraft(null);
              setBad(false); }}>{pick(W.cancel, lang)}</Button>
          </div>
          {bad && <p className={css.error} role="alert">
            {pick(W.nameNeeded, lang)}</p>}
        </Card>
      )}
    </div>
  );
}
