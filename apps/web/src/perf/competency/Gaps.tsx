import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import { Empty, PageFoot, PageHead } from "../../ui/templates";
import t from "../../ui/templates/templates.module.css";
import s from "../../people/talent/talent.module.css";
import { profileHref, Status } from "../../people/team/common";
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
      <details className={s.note}>
        <summary>{pick(W.why, lang)}</summary>
        <p>{pick(W.whyText, lang)}</p>
      </details>
      {ids.length === 0 ? <Empty title={pick(W.noPeople, lang)} /> : (
        <>
          <h2>{pick(W.byCompetency, lang)}</h2>
          <p className={s.note}>{pick(W.gapsNote, lang)}</p>
          <div className={`${s.scroll} ${s.reflow}`} role="region"
            tabIndex={0} aria-label={pick(W.byCompetency, lang)}>
            <table className={s.table}>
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
                      r.competencyId}`} className={s.name}>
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
          <h2>{pick(W.byPerson, lang)}</h2>
          <div className={`${s.scroll} ${s.reflow}`} role="region"
            tabIndex={0} aria-label={pick(W.byPerson, lang)}>
            <table className={s.table}>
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
                      <a href={profileHref(id)} className={s.name}>
                        {data.employee(id).name[lang]}</a>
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
    ? <Status tone="warn">{fill(W.gapOf, lang, { n: p.gap })}</Status>
    : <Status tone="ok">{pick(W.met, lang)}</Status>;
}
