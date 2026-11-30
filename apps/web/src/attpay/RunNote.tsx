import { fils } from "@payroll/engine";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { Money } from "../ui/Money";
import { attPayIsOn, attPolicyOf } from "./state";
import { useAttRun } from "./useAttRun";
import s from "./attpay.module.css";

/**
 * On the pay run's Review, beside what the next run carries: what the
 * attendance policies change in this run. Nothing at all while both
 * policies are flags only (the default), so the default story's pay
 * run reads as before.
 */
export function AttendanceRunNote() {
  const { state } = useDemo();
  if (!attPayIsOn(attPolicyOf(state))) return null;
  return <Note />;
}

function Note() {
  const { t } = useLocale();
  const run = useAttRun();
  if (run === null) return null;
  const moved = run.rows.filter((r) => r.netAfter !== r.netBefore);
  return (
    <p className={s.note} data-testid="attpay-run-note">
      {t("attpay.runNote", { month: run.month, n: moved.length })}{" "}
      <Money value={fils(run.netAfter - run.netBefore)} size="sm"
        tween={false} />{" "}
      <a href={hrefOf("attpay")}>{t("attpay.runOpen")}</a>
    </p>
  );
}
