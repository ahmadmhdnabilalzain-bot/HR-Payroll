import { Explainable } from "../components/explain";
import { useLocale } from "../i18n/LocaleProvider";
import { Card } from "../ui/kit";
import { PageFoot, PageHead } from "../ui/templates";
import tpl from "../ui/templates/templates.module.css";
import { lhref, LearnNav, useExplainCtx } from "./bits";
import { pathFigure } from "./explain";
import { onPath, pathProgress } from "./select";
import { useLearning } from "./store";
import type { Path } from "./types";
import v from "./v2.module.css";

function PathCard(p: { path: Path }) {
  const { t, lang } = useLocale();
  const { view, viewer, ids } = useLearning();
  const c = useExplainCtx(t("learning.subjectMe"));
  const mine = pathProgress(view, viewer.me, p.path);
  const lead = viewer.role !== "employee";
  const group = onPath(view, ids, p.path).filter((x) =>
    x.personId !== viewer.me || lead);
  return (
    <li className={v.item}>
      <div className={v.row}>
        <span className={v.main}>
          <a className={v.link} href={lhref("path", p.path.id)}>
            {p.path.title[lang]}</a>
          <span className={v.sub}>{p.path.about[lang]}</span>
        </span>
        <span className={v.end}>
          <span>{t("learning.pathCourses", { n: p.path.courseIds.length })}
          </span>
          {mine.started && (
            <Explainable explanation={pathFigure(c, p.path.id, viewer.me,
              mine.inDate)}>
              {t("learning.pathYou", { a: mine.done, b: mine.total })}
            </Explainable>)}
          {lead && <span>{t("learning.pathPeople", { n: group.length })}
          </span>}
        </span>
      </div>
    </li>
  );
}

/** `#/learning/paths`: the learning paths and how far the viewer (and
 * the people they may see) have got along each. */
export function Paths() {
  const { t } = useLocale();
  const { view } = useLearning();
  return (
    <section className={tpl.page} aria-labelledby="lp-h">
      <PageHead id="lp-h" title={t("learning.pathsTitle")}
        lede={t("learning.pathsLede")}
        back={{ label: t("learning.title"), href: lhref() }} />
      <LearnNav />
      <Card pad="md" container className={v.cols}>
        <ul className={v.rows} data-testid="path-list">
          {view.paths.map((x) => <PathCard key={x.id} path={x} />)}
        </ul>
      </Card>
      <PageFoot />
    </section>
  );
}
