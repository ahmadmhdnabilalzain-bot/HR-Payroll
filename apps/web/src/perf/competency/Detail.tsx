import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import { buttonClass } from "../../ui/Button";
import { PageFoot, PageHead } from "../../ui/templates";
import t from "../../ui/templates/templates.module.css";
import s from "../../people/talent/talent.module.css";
import { Outside } from "../../shell/Outside";
import { familiesOf } from "./families";
import { fill, pick, W } from "./words";
import { useCompState } from "./use";

/** One competency: its four levels with their behaviours, and the level
 * each grade band expects (per job family where a rule names one). */
export function Detail(p: { id: string }) {
  const { state, data } = useDemo();
  const { lang } = useLocale();
  const cs = useCompState();
  const c = cs.perfCompetencies.find((x) => x.id === p.id);
  if (c === undefined) return <Outside missing />;
  const may = (state.role === "hr" || state.role === "gm") &&
    !state.readOnly;
  const families = familiesOf(data.grades.roles());
  const family = (id: string | null): string => id === null
    ? pick(W.anyFamily, lang)
    : families.find((f) => f.id === id)?.name ?? id;
  return (
    <div className={t.page}>
      <PageHead title={pick(c.name, lang)} lede={pick(c.description, lang)}
        back={{ label: pick(W.title, lang), href: "#/perf-competency" }}
        actions={may ? <a className={buttonClass("primary")}
          href={`#/perf-competency/${c.id}/edit`}>{pick(W.edit, lang)}</a>
          : null} />
      <p className={s.note}>{pick(W.demo, lang)}</p>
      <section aria-labelledby="cmp-levels">
        <h2 id="cmp-levels">{pick(W.levels, lang)}</h2>
        <ol className={s.plain}>
          {c.levels.map((l) => (
            <li key={l.level} className={s.line}>
              <div className={s.main}>
                <span className={s.name}>
                  {fill(W.level, lang, { n: l.level })}: {pick(l.label,
                    lang)}
                </span>
                <ul>
                  {l.behaviours.map((b) => (
                    <li key={b.en}>{pick(b, lang)}</li>))}
                </ul>
              </div>
            </li>))}
        </ol>
      </section>
      <section aria-labelledby="cmp-rules">
        <h2 id="cmp-rules">{pick(W.expected, lang)}</h2>
        {c.expected.length === 0 ? <p className={s.note}>
          {pick(W.noRules, lang)}</p> : (
          <ul className={s.plain}>
            {c.expected.map((r, i) => (
              <li key={i} className={s.line}>
                {r.familyId === null ? fill(W.rule, lang, {
                  from: r.gradeFrom, to: r.gradeTo, level: r.level })
                  : fill(W.ruleFamily, lang, { family: family(r.familyId),
                    from: r.gradeFrom, to: r.gradeTo, level: r.level })}
              </li>))}
          </ul>
        )}
      </section>
      <PageFoot />
    </div>
  );
}
