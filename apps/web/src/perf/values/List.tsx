import type { ReactNode } from "react";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import { Card, SectionHeader } from "../../ui/kit";
import { Empty, PageHead } from "../../ui/templates";
import t from "../../ui/templates/templates.module.css";
import type { ValueDef } from "./state";
import { DEMO_WORD, pick, W } from "./words";
import css from "./values.module.css";

/** `#/perf-values`: the company's values and their behaviours. */
export function ValuesList() {
  const { state } = useDemo();
  const { lang } = useLocale();
  const demo = state.perfValues.some((v) =>
    v.description.en === DEMO_WORD.en);
  return (
    <div className={t.page}>
      <PageHead title={pick(W.title, lang)} lede={pick(W.lede, lang)} />
      {demo && <p className={css.muted}>{pick(W.demoNote, lang)}</p>}
      {state.perfValues.length === 0 ? (
        <Empty title={pick(W.empty, lang)} why={pick(W.emptyWhy, lang)} />
      ) : (
        <ul className={css.list} aria-label={pick(W.title, lang)}>
          {state.perfValues.map((v) => <ValueCard key={v.id} v={v} />)}
        </ul>
      )}
    </div>
  );
}

/** One value: its name, its description and its behaviours. Without
 * actions it only informs; with actions it holds real buttons. */
export function ValueCard(p: { v: ValueDef; actions?: ReactNode }) {
  const { lang } = useLocale();
  const v = p.v;
  const hasActions = p.actions !== undefined;
  return (
    <li data-value={v.id}>
      <Card as="section" variant="flat" pad="md"
        labelledBy={`val-${v.id}`}
        informational={!hasActions} container={hasActions}>
        <SectionHeader level={2} id={`val-${v.id}`}
          title={pick(v.name, lang)} />
        <p className={css.text}>{pick(v.description, lang)}</p>
        <h3 className={css.h3}>{pick(W.behaviours, lang)}</h3>
        {v.behaviours.length === 0 ? (
          <p className={css.muted}>{pick(W.noBehaviours, lang)}</p>
        ) : (
          <ul className={css.whyList}>
            {v.behaviours.map((b, i) => <li key={i}>{pick(b, lang)}</li>)}
          </ul>
        )}
        {p.actions}
      </Card>
    </li>
  );
}
