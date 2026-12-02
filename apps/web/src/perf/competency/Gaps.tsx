import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import { Avatar, Card, SectionHeader, StatusChip } from "../../ui/kit";
import { Empty, PageFoot, PageHead } from "../../ui/templates";
import t from "../../ui/templates/templates.module.css";
import css from "./competency.module.css";
import { profileHref } from "../../people/team/common";
import { competencyOptions, personGaps, teamGaps } from "./selectors";
import { fill, pick, W } from "./words";
import { useCompState, useMeId } from "./use";

/** The gap view. A manager sees their direct reports; HR and the General
 * manager see everyone. Per competency: how many have a gap and the
 * average gap; per person: the gap in each competency. */
export function Gaps() {
  const { state, data } = useDemo();
  const { lang } = useLocale();
  const cs = useCompState();
  const me = useMeId();
  const ids = state.role === "manager"
    ? data.grades.reportsTo(me)?.directReportIds ?? []
    : data.employees().map((e) => e.id);
  const team = teamGaps(cs, ids);
  const shown = competencyOptions(cs);
  return (
    <div className={t.page}>
      <PageHead title={pick(W.title, lang)} lede={pick(W.ledeGaps, lang)} />
      <Card variant="flat" container>
        <details className={css.disclosure}>
          <summary>{pick(W.why, lang)}</summary>
          <p>{pick(W.whyText, lang)}</p>
        </details>
      </Card>
      {ids.length === 0 ? <Empty title={pick(W.noPeople, lang)} /> : (
        <>
          <Card as="section" labelledBy="gaps-by-competency" container>
            <SectionHeader level={2} id="gaps-by-competency"
              title={pick(W.byCompetency, lang)} />
            <p className={css.note}>{pick(W.gapsNote, lang)}</p>
            <div className={`${css.scroll} ${css.reflow}`} role="region"
              tabIndex={0} aria-label={pick(W.byCompetency, lang)}>
              <table className={css.table}>
                <thead>
                  <tr>
                    <th scope="col">{pick(W.competency, lang)}</th>
                    <th scope="col">{pick(W.figures, lang)}</th>
                    <th scope="col">{pick(W.withGap, lang)}</th>
                    <th scope="col">{pick(W.avgGap, lang)}</th>
                  </tr>
                </thead>
                <tbody>
                  {team.map((r) => (
                    <tr key={r.competencyId}>
                      <th scope="row"><a href={`#/perf-competency/${
                        r.competencyId}`} className={css.name}>
                        {pick(r.name, lang)}</a></th>
                      <td data-label={pick(W.figures, lang)}>{r.figures}</td>
                      <td data-label={pick(W.withGap, lang)}>{r.withGap}</td>
                      <td data-label={pick(W.avgGap, lang)}>
                        {r.averageGap === null ? pick(W.noFigure, lang)
                          : r.averageGap.toFixed(1)}</td>
                    </tr>))}
                </tbody>
              </table>
            </div>
          </Card>
          <Card as="section" labelledBy="gaps-by-person" container>
            <SectionHeader level={2} id="gaps-by-person"
              title={pick(W.byPerson, lang)} />
            <div className={`${css.scroll} ${css.reflow}`} role="region"
              tabIndex={0} aria-label={pick(W.byPerson, lang)}>
              <table className={css.table}>
                <thead>
                  <tr>
                    <th scope="col">{pick(W.person, lang)}</th>
                    {shown.map((c) => (
                      <th key={c.id} scope="col">{pick(c.name, lang)}</th>))}
                  </tr>
                </thead>
                <tbody>
                  {ids.map((id) => (
                    <tr key={id}>
                      <th scope="row">
                        <span className={css.person}>
                          <Avatar id={id} name={data.employee(id).name[lang]}
                            size={32} />
                          <a href={profileHref(id)} className={css.name}>
                            {data.employee(id).name[lang]}</a>
                        </span>
                      </th>
                      {personGaps(cs, id).map((g) => (
                        <td key={g.competencyId}
                          data-label={pick(g.name, lang)}>
                          <GapCell gap={g.gap} />
                        </td>))}
                    </tr>))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
      <PageFoot />
    </div>
  );
}

function GapCell(p: { gap: number | null }) {
  const { lang } = useLocale();
  if (p.gap === null) return <span>{pick(W.noFigure, lang)}</span>;
  return p.gap > 0
    ? <StatusChip tone="attention">
      {fill(W.gapOf, lang, { n: p.gap })}</StatusChip>
    : <StatusChip tone="positive">{pick(W.met, lang)}</StatusChip>;
}
