import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import { buttonClass } from "../../ui/Button";
import { Card, IconChip } from "../../ui/kit";
import { Target } from "../../ui/kit/icons";
import { RowLink } from "../../ui/RowLink";
import { Empty, PageFoot, PageHead } from "../../ui/templates";
import t from "../../ui/templates/templates.module.css";
import css from "./competency.module.css";
import { fill, pick, W } from "./words";
import { useCompState } from "./use";

/** The framework list. HR and the General manager add and open
 * competencies here; each row opens the competency's page. */
export function Framework() {
  const { state } = useDemo();
  const { lang } = useLocale();
  const cs = useCompState();
  const may = (state.role === "hr" || state.role === "gm") &&
    !state.readOnly;
  return (
    <div className={t.page}>
      <PageHead title={pick(W.title, lang)} lede={pick(W.ledeFramework,
        lang)} actions={may ? <a className={buttonClass("primary")}
        href="#/perf-competency/new">{pick(W.add, lang)}</a> : null} />
      <p className={css.note}>{pick(W.demo, lang)}</p>
      {!may && <p className={css.note}>{pick(W.readOnly, lang)}</p>}
      {cs.perfCompetencies.length === 0 ? (
        <Empty title={pick(W.none, lang)} why={pick(W.noneWhy, lang)} />
      ) : (
        <Card pad="none" container>
          <ul className={css.rows} aria-label={pick(W.title, lang)}>
            {cs.perfCompetencies.map((c) => (
              <li key={c.id}>
                <RowLink href={`#/perf-competency/${c.id}`}
                  label={pick(c.name, lang)} className={css.row}>
                  <IconChip icon={Target} tone="accent" size={36} />
                  <span className={css.rowMain}>
                    <span className={css.rowName}>
                      {pick(c.name, lang)}</span>
                    <span className={css.rowSub}>
                      {pick(c.description, lang)}</span>
                  </span>
                  <span className={css.rowEnd}>
                    <span>{fill(W.levelCount, lang,
                      { n: c.levels.length })}</span>
                  </span>
                </RowLink>
              </li>
            ))}
          </ul>
        </Card>
      )}
      <PageFoot />
    </div>
  );
}
