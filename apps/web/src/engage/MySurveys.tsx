import { hrefOf } from "../demo/route";
import { formatDate } from "../i18n/format";
import { Card } from "../ui/kit";
import { LinkItem } from "../ui/RowLink";
import b from "../ui/button.module.css";
import { membersOf } from "./people";
import { canReadResults } from "./access";
import { Page, Pill } from "./parts";
import { surveyHref } from "./steps";
import { useEngage } from "./useEngage";
import s from "./engage.module.css";

/**
 * `#/engage/mine`: the surveys that ask me, open first. One answer a
 * person; an answered survey says so and offers nothing more.
 */
export function MySurveys() {
  const { view, viewer, say, d, lang } = useEngage();
  const mine = view.surveys.filter((r) => r.phase !== "draft" &&
    r.phase !== "scheduled" &&
    membersOf(d, r.def.audience).some((p) => p.id === viewer.me))
    .sort((a, c) => Number(c.phase === "open") - Number(a.phase === "open"));
  return (
    <Page id="eg-mine" title={say("my.title")} lede={say("my.lede")}>
      {mine.length === 0 ? <p className={s.muted}>{say("my.none")}</p> : (
        <ul className={s.list} aria-label={say("my.title")}>
          {mine.map((r) => {
            const done = r.answered.includes(viewer.me);
            const todo = r.phase === "open" && !done && !viewer.readOnly;
            // To answer: the answer page. Otherwise results readers open
            // the survey; for everyone else an answered or closed survey
            // is a status line only.
            const href = todo ? hrefOf("engage", "answer", r.def.id)
              : canReadResults(viewer) ? surveyHref(r.def.id) : undefined;
            return (
              <LinkItem key={r.def.id} href={href}
                data-static={href === undefined ? "" : undefined}>
                <Card container pad="md" className={s.card}>
                  <div className={s.cardHead}>
                    <h2 className={s.cardTitle}>{r.def.title}</h2>
                    <Pill strong={r.phase === "open" && !done}>
                      {done ? say("my.done") : r.phase === "open"
                        ? say("my.todo") : say("my.closed")}</Pill>
                  </div>
                  <p className={s.meta}>{say("my.until", {
                    date: formatDate(r.def.closesOn, lang) })}
                  {" · "}{r.def.anonymous ? say("my.anon") : say("my.named")}
                  </p>
                  {r.phase === "open" && !done && !viewer.readOnly && (
                    <div className={s.actions}>
                      <a className={`${b.btn} ${b.primary}`}
                        href={hrefOf("engage", "answer", r.def.id)}>
                        {say("my.answer")}</a>
                    </div>)}
                </Card>
              </LinkItem>);
          })}
        </ul>)}
    </Page>
  );
}
