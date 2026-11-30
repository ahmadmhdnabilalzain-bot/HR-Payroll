import { useLocale } from "../i18n/LocaleProvider";
import { lhref } from "./bits";
import { Decide } from "./Decide";
import { useLearning } from "./store";
import s from "./learning.module.css";

/** The item page's panel for a course: confirm or decline in place when
 * a completion waits, otherwise where to go next. */
export function LearningFix(p: { id: string }) {
  const { t } = useLocale();
  const { view, viewer } = useLearning();
  const [personId = "", courseId = ""] = p.id.split(":");
  const e = view.enrol(personId, courseId);
  if (e === undefined) return null;
  if (e.state === "review") {
    return <Decide personId={personId} courseId={courseId} />;
  }
  const mine = personId === viewer.me;
  return (
    <p className={s.muted}><a href={mine ? lhref("mine")
      : lhref("person", personId)}>{t(mine ? "learning.openMine"
        : "learning.openPerson")}</a></p>
  );
}
