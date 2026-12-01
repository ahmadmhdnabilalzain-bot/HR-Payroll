import type { ReactNode } from "react";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import { Empty, PageHead } from "../../ui/templates";
import t from "../../ui/templates/templates.module.css";
import s from "../../talentx/assess/assess.module.css";
import type { ValueDef } from "./state";
import { DEMO_WORD, pick, W } from "./words";

/** `#/perf-values`: the company's values and their behaviours. */
export function ValuesList() {
  const { state } = useDemo();
  const { lang } = useLocale();
  const demo = state.perfValues.some((v) =>
    v.description.en === DEMO_WORD.en);
  return (
    <div className={t.page}>
      <PageHead title={pick(W.title, lang)} lede={pick(W.lede, lang)} />
      {demo && <p className={s.muted}>{pick(W.demoNote, lang)}</p>}
      {state.perfValues.length === 0 ? (
        <Empty title={pick(W.empty, lang)} why={pick(W.emptyWhy, lang)} />
      ) : (
        <ul className={s.list} aria-label={pick(W.title, lang)}>
          {state.perfValues.map((v) => <ValueCard key={v.id} v={v} />)}
        </ul>
      )}
    </div>
  );
}

/** One value: its name, its description and its behaviours. */
export function ValueCard(p: { v: ValueDef; actions?: ReactNode }) {
  const { lang } = useLocale();
  const v = p.v;
  return (
    <li className={s.card} data-value={v.id}>
      <h2 className={s.h2}>{pick(v.name, lang)}</h2>
      <p className={s.text}>{pick(v.description, lang)}</p>
      <h3 className={s.h3}>{pick(W.behaviours, lang)}</h3>
      {v.behaviours.length === 0 ? (
        <p className={s.muted}>{pick(W.noBehaviours, lang)}</p>
      ) : (
        <ul className={s.whyList}>
          {v.behaviours.map((b, i) => <li key={i}>{pick(b, lang)}</li>)}
        </ul>
      )}
      {p.actions}
    </li>
  );
}
