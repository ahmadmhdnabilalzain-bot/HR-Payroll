import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { goesInto, monthName, type GoesInto as Goes } from "./cutoff";
import s from "./flags.module.css";

/** The sentence for an entry made today: which month's payroll it
 * joins and why, by the cut-off day and the state of that payroll. */
export function useGoesIntoText(on?: string): string {
  const { t } = useLocale();
  const { data, state } = useDemo();
  return goesIntoText(t, goesInto(data, state, on));
}

export function goesIntoText(t: ReturnType<typeof useLocale>["t"],
  g: Goes): string {
  const vars = { month: monthName(g.month), run: monthName(g.runMonth),
    day: g.cutoffDay ?? 0 };
  switch (g.why) {
    case "closed": return t("flags.goesNextClosed", vars);
    case "after-cutoff": return t("flags.goesNextAfter", vars);
    case "before-cutoff": return t("flags.goesThis", vars);
    case "calculated": return t("flags.goesNextCalculated", vars);
  }
}

/**
 * One line wherever a person might look for a way to type over a
 * worked-out pay figure (24bk, ruling 24bj point 3): there is none.
 * An amount the company covers is a payment added for next month, as
 * an entry with a category and a reason (the correction flow).
 */
export function NoManualEdits() {
  const { t } = useLocale();
  return (
    <p className={s.goes} data-testid="no-manual-edits">
      {t("flags.addPaymentHelp")}{" "}
      <a href="#/pay-run/corrections">{t("flags.addPayment")}</a></p>
  );
}

/** The line on a confirmation or a request page. */
export function GoesIntoLine() {
  const text = useGoesIntoText();
  return <p className={s.goes} data-testid="goes-into">{text}</p>;
}
