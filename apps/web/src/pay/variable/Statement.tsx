import { Explainable } from "../../components/explain";
import { useLocale } from "../../i18n/LocaleProvider";
import { createT, type T } from "../../i18n/t";
import { HoldBackLines } from "../../intel/pay/holdback/HoldBackLines";
import { Money } from "../../ui/Money";
import { AttainmentMeter } from "./Meters";
import { Clawback, VarList, VarRow } from "./rows";
import type { PdfCell, PdfDoc, PdfSection } from "../../pdf";
import type { CommissionStatement, VariableSource } from "./source";
import s from "../pay.module.css";

/**
 * One salesperson's statement: an attainment meter on the tier bands,
 * then lines for target, sales and attainment, each band with its
 * rate, the commission, the clawback and what is paid. Used on the pay
 * side and on the employee's own page.
 */
export function StatementLines(p: { v: VariableSource;
  st: CommissionStatement; label: string }) {
  const { v, st } = p;
  const { t } = useLocale();
  const att = (
    <Explainable explanation={v.attainment(st)}>
      <span className="tabular">{st.display.attainment}</span>
    </Explainable>
  );
  return (
    <div className={s.stack}>
      <AttainmentMeter tiers={v.commission.tiers}
        attainmentBps={st.attainmentBps} figure={att}
        attainmentText={st.display.attainment} />
      <VarList label={p.label}>
        <VarRow title={t("swPay.stmTarget")}
          end={<Money value={st.target} size="sm" />} />
        <VarRow title={t("swPay.stmBooked")}
          end={<Money value={st.booked} size="sm" />} />
        <VarRow title={t("swPay.comAttainment")} note={t("swPay.stmAttNote")}
          end={att} />
        {st.bands.map((x) => (
          <VarRow key={x.id} title={x.label}
            note={t("swPay.stmBandNote", { rate: x.rateText })}
            end={<Money value={x.commission} size="sm" />} />
        ))}
        <VarRow title={t("swPay.stmBefore")}
          end={<Explainable explanation={v.commissionOf(st)}>
            <Money value={st.commission} size="sm" /></Explainable>} />
        <VarRow title={t("swPay.comClawback")} note={st.reversedSales === 0n
          ? t("swPay.stmNoCancel") : t("swPay.stmCancelled")}
        end={st.clawback === 0n
          ? <span className={s.muted}>{t("swPay.shNone")}</span>
          : <Clawback amount={st.clawback} word={false} />} />
        <VarRow title={t("swPay.comToPay")} note={st.carried > 0n
          ? t("swPay.stmCarried") : t("swPay.stmJoins")}
        end={<Explainable explanation={v.payableOf(st)}>
          <Money value={st.net} size="sm" /></Explainable>} />
      </VarList>
      <HoldBackLines employeeId={st.employeeId} />
    </div>
  );
}

/** The same statement as a PDF: the same lines, from the same data. */
export function statementPdf(v: VariableSource, st: CommissionStatement,
  title: string, extra: PdfSection[] = [], t: T = createT("en")): PdfDoc {
  return {
    kind: "statement", title,
    subtitle: t("swPay.comJobDept", { job: st.jobText,
      department: st.departmentText }),
    sections: [{ kvs: [
      [t("swPay.stmTarget"), { fils: st.target }],
      [t("swPay.stmBooked"), { fils: st.booked }],
      [t("swPay.stmPdfAtt"), st.display.attainment],
      ...st.bands.map((x): [string, PdfCell] => [t("swPay.stmPdfBand",
        { label: x.label, rate: x.rateText }), { fils: x.commission }]),
      [t("swPay.stmBefore"), { fils: st.commission }],
      [t("swPay.comClawback"), st.clawback === 0n ? t("swPay.shNone")
        : { fils: st.clawback, signed: true }],
      [t("swPay.comToPay"), { fils: st.net }]] },
    { heading: t("swPay.comPlan"), paragraphs: [v.commission.basis,
      v.commission.notComputed] }, ...extra],
  };
}
