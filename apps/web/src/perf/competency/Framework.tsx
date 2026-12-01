import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import { buttonClass } from "../../ui/Button";
import { RowLink } from "../../ui/RowLink";
import { Empty, PageFoot, PageHead } from "../../ui/templates";
import t from "../../ui/templates/templates.module.css";
import s from "../../people/talent/talent.module.css";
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
      <p className={s.note}>{pick(W.demo, lang)}</p>
      {!may && <p className={s.note}>{pick(W.readOnly, lang)}</p>}
      {cs.perfCompetencies.length === 0 ? (
        <Empty title={pick(W.none, lang)} why={pick(W.noneWhy, lang)} />
      ) : (
        <ul className={s.plain} aria-label={pick(W.title, lang)}>
          {cs.perfCompetencies.map((c) => (
            <li key={c.id} className={s.line}>
              <RowLink href={`#/perf-competency/${c.id}`}
                label={pick(c.name, lang)}>
                <span className={s.main}>
                  <span className={s.name}>{pick(c.name, lang)}</span>
                  <span className={s.sub}>{pick(c.description, lang)}</span>
                </span>
                <span className={s.end}>
                  <span>{fill(W.levelCount, lang,
                    { n: c.levels.length })}</span>
                </span>
              </RowLink>
            </li>
          ))}
        </ul>
      )}
      <PageFoot />
    </div>
  );
}
