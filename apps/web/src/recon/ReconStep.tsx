import { seatOf } from "../nav/seats";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { Icon } from "../ui/Icon";
import { RowLink } from "../ui/RowLink";
import { Status } from "../ui/Status";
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
    <RowLink href={periodHref(CURRENT)} className={s.card}>
      <span className={s.cardHead}>
        <span className={s.itemMain}>
          <span className={s.h2}>{t("swRecon.stepNext")}</span>
          <span className={s.itemSub}>{t("swRecon.stepCheck",
            { bank: payrollBank(), file: salaryFile() })}</span>
        </span>
        <Status tone={r.status === "signed" ? "done" : "neutral"}>
          {statusWord(r.status, r.result.counts.open)}</Status>
        <Icon name="chevronEnd" size={20} />
      </span>
    </RowLink>
  );
}
