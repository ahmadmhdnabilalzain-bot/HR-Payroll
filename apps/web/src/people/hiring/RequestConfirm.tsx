import type { Fils } from "@payroll/engine";
import type { ReasonChoice } from "../../demo/hiring-state";
import { useLocale } from "../../i18n/LocaleProvider";
import { Money } from "../../ui/Money";
import b from "../../ui/button.module.css";
import { Sheet } from "../../ui/templates";
import h from "./hiring.module.css";

/**
 * The last step before "Request a hire" goes on: the same figures the
 * form shows, read back in one place. Only "Send request" sends it;
 * "Back" (or Esc, or the close button) returns to the form unchanged.
 */
export function RequestConfirm(p: { open: boolean; title: string;
  grade: number; people: number; reason: Exclude<ReasonChoice, "">;
  /** The start day, as the cost summary words it. */
  start: string; firstYear: Fils; onBack(): void; onSend(): void }) {
  const { t } = useLocale();
  return (
    <Sheet open={p.open} title={t("swHiring.rfConfirmTitle")}
      onClose={p.onBack}>
      <div className={h.stack}>
        <p className={h.summaryLede}>{t("swHiring.rfConfirmLede")}</p>
        <dl className={h.summaryFigures}>
          <div>
            <dt>{t("swHiring.gRole")}</dt>
            <dd>{p.title}</dd>
          </div>
          <div>
            <dt>{t("swHiring.gGrade")}</dt>
            <dd>{t("swHiring.gGradeN", { grade: p.grade })}</dd>
          </div>
          <div>
            <dt>{t("swHiring.rfHowMany")}</dt>
            <dd>{t("swHiring.gPeople", { count: p.people })}</dd>
          </div>
          <div>
            <dt>{t("swHiring.rfTargetStart")}</dt>
            <dd>{p.start}</dd>
          </div>
          <div>
            <dt>{t("swHiring.gReason")}</dt>
            <dd>{p.reason === "new" ? t("swHiring.gNewRole")
              : t("swHiring.gReplaces")}</dd>
          </div>
          <div>
            <dt>{t("swHiring.gFirstYearCost")}</dt>
            <dd><Money value={p.firstYear} size="md" tween={false} /></dd>
          </div>
        </dl>
        <div className={h.actions}>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={p.onBack}>{t("swHiring.rfConfirmBack")}</button>
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={p.onSend}>{t("swHiring.rfConfirmSend")}</button>
        </div>
      </div>
    </Sheet>
  );
}
