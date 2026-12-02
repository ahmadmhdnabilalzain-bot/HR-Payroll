import { commissionStatus } from "../demo/commission-state";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { personFor } from "../demo/time-off";
import { enabled } from "../tenant/modules";
import { useVariableSource } from "../pay/variable/load";
import { useHoldBackSections } from "../intel/pay/holdback/HoldBackLines";
import { statementPdf, StatementLines } from "../pay/variable/Statement";
import { DownloadDoc } from "../ui/DownloadDoc";
import { Card, SectionHeader } from "../ui/kit";
import m from "./mine.module.css";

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
    <Card as="section" labelledBy="mycomm" pad="md" container>
      <SectionHeader level={2} id="mycomm" title={t("swProMeDocs.meCommTitle",
        { month: v.commission.monthText })} />
      {status === "signed" ? (
        <div className={m.stack}>
          <StatementLines v={v} st={st} label={t("swProMeDocs.meCommAria")} />
          <p className={m.note}>{t("swProMeDocs.meCommJoins",
            { paidWith: v.commission.paidWith })}</p>
          <DownloadDoc menu={false} doc={() => statementPdf(v, st,
            `Commission statement, ${v.commission.monthText}: ${st.name}`,
            hold)} />
        </div>
      ) : (
        <p className={m.muted}>{t("swProMeDocs.meCommPending",
          { month: v.commission.monthText })}</p>
      )}
    </Card>
  );
}
