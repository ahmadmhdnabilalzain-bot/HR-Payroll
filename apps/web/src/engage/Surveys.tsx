import { hrefOf } from "../demo/route";
import { formatDate } from "../i18n/format";
import b from "../ui/button.module.css";
import { Card } from "../ui/kit";
import { RowChevron } from "../ui/RowLink";
import { canBuild, canReadResults } from "./access";
import { audienceText } from "./people";
import { NotAvailable, Page, Pill } from "./parts";
import { surveyHref } from "./steps";
import { useEngage } from "./useEngage";
import s from "./engage.module.css";

/**
 * `#/engage`: every survey, newest first, for HR and the General
 * manager. A row opens the survey; HR starts a new one in the builder.
 */
export function Surveys() {
  const { view, viewer, say, d, lang } = useEngage();
  if (!canReadResults(viewer)) return <NotAvailable />;
  const rows = view.surveys.filter((r) => r.phase !== "draft" ||
    canBuild(viewer));
  return (
    <Page id="eg-surveys" title={say("sv.title")} lede={say("sv.lede")}
      actions={canBuild(viewer) ? <a className={`${b.btn} ${b.primary}`}
        href={hrefOf("engage", "builder")}>{say("sv.new")}</a> : undefined}>
      {rows.length === 0 ? <p className={s.muted}>{say("sv.none")}</p> : (
        <ul className={s.list} aria-label={say("sv.title")}>
          {rows.map((r) => (
            <li key={r.def.id}>
              <Card href={surveyHref(r.def.id)} pad="md" className={s.card}>
                <span className={s.cardHead}>
                  <span className={s.cardTitle}>{r.def.title}</span>
                  <Pill strong={r.phase === "open"}>
                    {say(`phase.${r.phase}`)}</Pill>
                </span>
                <span className={s.meta}>
                  {say("sv.line", { who: audienceText(d, r.def.audience),
                    from: formatDate(r.def.opensOn, lang),
                    to: formatDate(r.def.closesOn, lang) })}
                  {" · "}{r.def.anonymous ? say("sv.anon") : say("sv.named")}
                </span>
                <span className={s.meta}>
                  {r.phase === "draft" ? say("sv.notSent")
                    : say("sv.answered", { n: r.answered.length,
                      total: r.invited })}
                  <RowChevron />
                </span>
              </Card>
            </li>))}
        </ul>)}
      <p className={s.basis}>{say("sv.basis")}</p>
    </Page>
  );
}
