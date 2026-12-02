import { seatOf } from "../nav/seats";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { Card, KitIcon, StatusChip } from "../ui/kit";
import { ChevronRight } from "../ui/kit/icons";
import { CURRENT, maySee, periodHref, statusWord, useRecon } from "./model";
import s from "./recon.module.css";
import { payrollBank, salaryFile } from "../tenant/say";

/**
 * The step after the salary file download: Bank reconciliation, with
 * where it stands ("Waiting for" its statement, "6 exceptions").
 * It is a pointer, not a decision: it adds nothing to "Waiting for a
 * decision".
 */
export function ReconStep() {
  const { t } = useLocale();
  const { state } = useDemo();
  const r = useRecon(CURRENT);
  if (!maySee(seatOf(state))) return null;
  return (
    <Card href={periodHref(CURRENT)} variant="flat" pad="md"
      className={s.linkRow}>
      <span className={s.cardHead}>
        <span className={s.itemMain}>
          <span className={s.itemTitle}>{t("swRecon.stepNext")}</span>
          <span className={s.itemSub}>{t("swRecon.stepCheck",
            { bank: payrollBank(), file: salaryFile() })}</span>
        </span>
        <StatusChip tone={r.status === "signed" ? "positive" : "neutral"}>
          {statusWord(r.status, r.result.counts.open)}</StatusChip>
        <KitIcon icon={ChevronRight} size={20} />
      </span>
    </Card>
  );
}
