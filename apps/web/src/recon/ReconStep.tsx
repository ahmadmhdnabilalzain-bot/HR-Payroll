import { seatOf } from "../nav/seats";
import { useDemo } from "../demo/state";
import { Icon } from "../ui/Icon";
import { RowLink } from "../ui/RowLink";
import { Status } from "../pay/parts";
import { CURRENT, maySee, periodHref, statusWord, useRecon } from "./model";
import s from "./recon.module.css";
import { payrollBank, salaryFile } from "../tenant/say";

/**
 * The step after the salary file download: Bank reconciliation, with
 * where it stands ("Waiting for" the payroll bank's statement, "6
 * exceptions").
 * It is a pointer, not a decision: it adds nothing to "Waiting for a
 * decision".
 */
export function ReconStep() {
  const { state } = useDemo();
  const r = useRecon(CURRENT);
  if (!maySee(seatOf(state))) return null;
  return (
    <RowLink href={periodHref(CURRENT)} className={s.card}>
      <span className={s.cardHead}>
        <span className={s.itemMain}>
          <span className={s.h2}>Next: bank reconciliation</span>
          <span className={s.itemSub}>Check {payrollBank()} statement against
            what the {salaryFile()} said.</span>
        </span>
        <Status tone={r.status === "signed" ? "done" : "neutral"}>
          {statusWord(r.status, r.result.counts.open)}</Status>
        <Icon name="chevronEnd" size={20} />
      </span>
    </RowLink>
  );
}
