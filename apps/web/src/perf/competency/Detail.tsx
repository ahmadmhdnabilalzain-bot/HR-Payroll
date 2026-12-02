import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import { buttonClass } from "../../ui/Button";
import { Card, SectionHeader } from "../../ui/kit";
import { PageFoot, PageHead } from "../../ui/templates";
import t from "../../ui/templates/templates.module.css";
import css from "./competency.module.css";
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
      <p className={css.note}>{pick(W.demo, lang)}</p>
      <Card as="section" labelledBy="cmp-levels" pad="md" informational>
        <SectionHeader level={2} id="cmp-levels"
          title={pick(W.levels, lang)} />
        <ol className={css.levels}>
          {c.levels.map((l) => (
            <li key={l.level} className={css.level}>
              <span className={css.levelName}>
                {fill(W.level, lang, { n: l.level })}: {pick(l.label,
                  lang)}
              </span>
              <ul className={css.behav}>
                {l.behaviours.map((b) => (
                  <li key={b.en}>{pick(b, lang)}</li>))}
              </ul>
            </li>))}
        </ol>
      </Card>
      <Card as="section" labelledBy="cmp-rules" pad="md" informational>
        <SectionHeader level={2} id="cmp-rules"
          title={pick(W.expected, lang)} />
        {c.expected.length === 0 ? <p className={css.note}>
          {pick(W.noRules, lang)}</p> : (
          <ul className={css.rules}>
            {c.expected.map((r, i) => (
              <li key={i} className={css.rule}>
                {r.familyId === null ? fill(W.rule, lang, {
                  from: r.gradeFrom, to: r.gradeTo, level: r.level })
                  : fill(W.ruleFamily, lang, { family: family(r.familyId),
                    from: r.gradeFrom, to: r.gradeTo, level: r.level })}
              </li>))}
          </ul>
        )}
      </Card>
      <PageFoot />
    </div>
  );
}
