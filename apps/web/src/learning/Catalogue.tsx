import { Explainable } from "../components/explain";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { FilterList } from "../ui/templates";
import { canAssignAny } from "./access";
import { lhref, LearnNav, useExplainCtx } from "./bits";
import { catalogueFigure } from "./explain";
import { durationText, passText, validityText } from "./fmt";
import { useEnrolMe } from "./SelfEnrol";
import { useLearning } from "./store";
import type { Course } from "./types";

/**
 * `#/learning/catalogue`: every course, with its category, time,
 * whether it is required, how long a completion lasts, the pass mark
 * and the provider. A person may enrol on an optional course from here;
 * HR and managers go on to assign it. A course has no cost shown: this
 * is not a purchasing list.
 */
export function Catalogue() {
  const { t, lang } = useLocale();
  const { view, viewer } = useLearning();
  const c = useExplainCtx(t("learning.subjectCatalogue"));
  const enrol = useEnrolMe();
  const required = view.courses.filter((x) => x.mandatory).length;
  return (
    <FilterList<Course> title={t("learning.catalogueTitle")}
      rows={[...view.courses]} rowKey={(x) => x.id}
      searchText={(x) => `${x.title.en} ${x.title.ar} ${x.category.en} ` +
        x.provider} rowHref={(x) => lhref("course", x.id)}
      actions={canAssignAny(viewer) ? (
        <a className={`${b.btn} ${b.primary}`} href={lhref("assign")}>
          {t("learning.assign")}</a>) : undefined}
      lede={t("learning.catalogueLede")} meta={<LearnNav />}
      summary={[{ label: t("learning.fig_courses"), value: (
        <Explainable explanation={catalogueFigure(c, false)}>
          {view.courses.length}</Explainable>) },
      { label: t("learning.fig_required"), value: (
        <Explainable explanation={catalogueFigure(c, true)}>
          {required}</Explainable>) }]}
      segments={[
        { id: "all", label: t("learning.segAll"), match: () => true },
        { id: "req", label: t("learning.segRequired"),
          match: (x) => x.mandatory },
        { id: "opt", label: t("learning.segOptional"),
          match: (x) => !x.mandatory }]}
      columns={[
        { key: "t", label: t("learning.colCourse"), render: (x) => (
          <span>{x.title[lang]}{" "}<span className="visually-hidden">
            {x.mandatory ? t("learning.required")
              : t("learning.optional")}</span></span>) },
        { key: "c", label: t("learning.colCategory"),
          render: (x) => x.category[lang] },
        { key: "k", label: t("learning.colKind"), render: (x) =>
          x.mandatory ? t("learning.required") : t("learning.optional") },
        { key: "d", label: t("learning.colDuration"),
          render: (x) => durationText(t, x.minutes) },
        { key: "v", label: t("learning.colValidity"),
          render: (x) => validityText(t, x) },
        { key: "p", label: t("learning.colPass"),
          render: (x) => passText(t, x) },
        { key: "o", label: t("learning.colProvider"),
          render: (x) => x.provider }]}
      rowActions={(x) => enrol(x)}
      empty={t("learning.catalogueNone")} />
  );
}
