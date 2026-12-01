import { useMemo } from "react";
import { hrefOf } from "../../demo/route";
import { NextJournal } from "../../payfx/NextJournal";
import { heldOutIds } from "../../payfx/hold";
import { loadPayFx, payfxIfLoaded } from "../../payfx/load";
import { useDemo } from "../../demo/state";
import { deptHrefByName } from "../dash/itemSeam";
import { useExtras } from "../../demo/data/payroll-extras-load";
import { useLocale } from "../../i18n/LocaleProvider";
import { Money } from "../../ui/Money";
import { ReportPage } from "../../ui/templates";
import { useCellMoney as useMoney } from "../../pay/gate/cell-money";

/**
 * X08: October's pay as debits and credits, a view for the finance
 * team. Built from the run as it stands (IBANs entered move held pay
 * into the salary file line). Not an accounting entry.
 */
export function Journal() {
  const x = useExtras();
  const { t } = useLocale();
  const { data, state } = useDemo();
  const { m } = useMoney();
  const fx = payfxIfLoaded();
  if (fx === null) void loadPayFx();
  const held = useMemo(() => new Map(state.salaryHolds.filter((h) =>
    heldOutIds(data, state).includes(h.employeeId))
    .map((h) => [h.employeeId, h.reason])), [state, data]);
  const j = held.size === 0 || fx === null ? x.journal(state.ibans)
    : fx.holdJournal(state.ibans, held);
  const why = x.journalExplain(j);
  const last = j.lines.length;
  const rows = [...j.lines.map((l) => [l.account, l.department,
    l.side === "debit" ? m(l.amount) : "", l.side === "credit"
      ? m(l.amount) : ""]),
  [t("swReports.jnTotal"), "", m(j.debits), m(j.credits)]];
  return (
    <>
    <ReportPage title={t("swReports.jnTitle")}
      period={t("swReports.jnPeriod", { period: j.period })}
      figure={{ label: j.balanced ? t("swReports.jnBalanced")
        : t("swReports.jnUnbalanced"),
      value: <Money value={j.debits} size="lg" tween={false} />,
      explanation: why.debits }}
      explain={(r, c) => r !== last ? undefined : c === 2 ? why.debits
        : c === 3 ? why.credits : undefined}
      columns={[{ label: t("swReports.jnColLine") },
        { label: t("swReports.jnColDept") },
        { label: t("swReports.jnColDebit"), end: true },
        { label: t("swReports.jnColCredit"), end: true }]}
      rows={rows} csvName="payroll-journal-view-2026-10.csv"
      rowHref={(r) => {
        // A line opens its department's people; a line for the whole
        // company, and the total, open the payroll summary.
        const l = j.lines[r];
        return (l === undefined ? undefined
          : deptHrefByName(data.departments(), l.department))
          ?? hrefOf("reports", "summary");
      }}
      note={j.note} framed />
    <NextJournal />
    </>
  );
}
