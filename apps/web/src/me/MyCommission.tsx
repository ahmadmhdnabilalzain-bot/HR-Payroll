import { commissionStatus } from "../demo/commission-state";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { personFor } from "../demo/time-off";
import { enabled } from "../tenant/modules";
import { useVariableSource } from "../pay/variable/load";
import { useHoldBackSections } from "../intel/pay/holdback/HoldBackLines";
import { statementPdf, StatementLines } from "../pay/variable/Statement";
import { DownloadDoc } from "../ui/DownloadDoc";
import s from "../pay/pay.module.css";

/**
 * P66, the employee's side: their own commission statement, on the
 * payslip page, once the General manager has signed the month off.
 * Nothing shows for someone who is not on the commission plan.
 */
export function MyCommission() {
  const v = useVariableSource();
  const { t } = useLocale();
  const { data, state } = useDemo();
  const me = personFor(data, state.role);
  const st = v.commission.statements.find((x) => x.employeeId === me);
  const hold = useHoldBackSections(st?.employeeId ?? "");
  if (st === undefined || !enabled("sales-commission")) return null;
  const month = state.commissionMonths[v.commission.month];
  const status = commissionStatus(month);
  return (
    <section className={`${s.page} ${s.section}`} aria-labelledby="mycomm">
      <h2 id="mycomm" className={s.sectionTitle}>
        {t("swProMeDocs.meCommTitle", { month: v.commission.monthText })}</h2>
      {status === "signed" ? (
        <>
          <StatementLines v={v} st={st} label={t("swProMeDocs.meCommAria")} />
          <p className={s.note}>{t("swProMeDocs.meCommJoins",
            { paidWith: v.commission.paidWith })}</p>
          <DownloadDoc menu={false} doc={() => statementPdf(v, st,
            `Commission statement, ${v.commission.monthText}: ${st.name}`,
            hold)} />
        </>
      ) : (
        <p className={s.muted}>{t("swProMeDocs.meCommPending",
          { month: v.commission.monthText })}</p>
      )}
    </section>
  );
}
