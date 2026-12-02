import { useDemo } from "../demo/state";
import type { Role } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { Card, SectionHeader } from "../ui/kit";
import s from "./clock.module.css";

/**
 * Who reads the drafting note on the wording of the attendance notice:
 * HR and IT, the seats that set attendance up. Not the employee, and
 * not the General manager or a manager.
 */
export function mayReadNoticeWording(role: Role): boolean {
  return role === "hr" || role === "it";
}

/**
 * The counsel drafting note, moved here from the employee's notice
 * sheet. Same wording; shown on the Setup page for attendance only.
 */
export function AttendanceNoticeWording() {
  const { data, state } = useDemo();
  const { t } = useLocale();
  if (!mayReadNoticeWording(state.role)) return null;
  return (
    <Card as="section" labelledBy="att-notice" pad="md">
      <SectionHeader level={2} id="att-notice"
        title={t("swMisc.clockSetupNoticeTitle")} />
      <p className={s.note}>{t("swMisc.clockQuestions", {
        review: data.clock.noticeReview,
        questions: data.clock.questions.join(" ") })}</p>
    </Card>
  );
}
