import type { ReactNode } from "react";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { useLearnDo } from "./actions";
import { checkEnrol } from "./check";
import { useLearning } from "./store";
import type { Course } from "./types";

/**
 * "Enrol me" for an optional course (a person enrols themselves; a
 * required course is assigned by HR or a manager, never self-chosen).
 * Returns what to draw for a course: the button, a word that the person
 * is already on it, or nothing.
 */
export function useEnrolMe(): (c: Course) => ReactNode {
  const { t, lang } = useLocale();
  const { view, viewer } = useLearning();
  const act = useLearnDo();
  return (c) => {
    if (c.mandatory || viewer.readOnly) return null;
    if (view.enrol(viewer.me, c.id) !== undefined &&
      checkEnrol(viewer, view, c.id) !== null) {
      return <span>{t("learning.youAreOn")}</span>;
    }
    if (checkEnrol(viewer, view, c.id) !== null) return null;
    return (
      <button type="button" className={`${b.btn} ${b.secondary}`}
        aria-label={t("learning.enrolMeFor", { course: c.title[lang] })}
        onClick={() => act({ kind: "enrol", courseId: c.id },
          "learning.toastEnrolled", { course: c.title[lang] })}>
        {t("learning.enrolMe")}</button>
    );
  };
}
