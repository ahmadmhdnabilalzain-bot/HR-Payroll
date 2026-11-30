import type { ReactNode } from "react";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { itemHref } from "../item/href";
import { lhref, HealthPill } from "./bits";
import { keyOf, type Enrol } from "./model";
import { healthOf } from "./select";
import { useLearning } from "./store";
import s from "./learning.module.css";

/**
 * One person on one course as a list row: the person (a link to their
 * learning), the course (a link to the item page), the day that matters
 * and the state. `act` is for the buttons a screen puts at the end.
 */
export function EnrolLine(p: { e: Enrol; act?: ReactNode;
  day?: string | undefined }) {
  const { lang, t } = useLocale();
  const { view } = useLearning();
  const who = view.person(p.e.personId);
  const course = view.course(p.e.courseId);
  const day = p.day ?? (p.e.state === "completed" ? p.e.expiresOn
    : p.e.claim?.on ?? p.e.dueOn);
  const word = p.e.state === "review" ? t("learning.sentOn")
    : p.e.state === "completed" ? t("learning.lapsesOn")
      : t("learning.dueOn");
  return (
    <li className={s.line}>
      <span className={s.main}>
        <a href={lhref("person", p.e.personId)}>
          {who?.name[lang] ?? p.e.personId}</a>
        <span className={s.sub}>
          <a href={itemHref("learning", keyOf(p.e.personId, p.e.courseId))}>
            {course?.title[lang] ?? p.e.courseId}</a>
          {day === null || day === undefined ? ""
            : ` · ${word} ${formatDate(day, lang)}`}</span>
      </span>
      <span className={s.end}>
        <HealthPill h={healthOf(view, p.e)} />
        {p.act}
      </span>
    </li>
  );
}
