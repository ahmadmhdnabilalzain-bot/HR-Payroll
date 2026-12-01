import { useLocale } from "../../i18n/LocaleProvider";
import { Money } from "../../ui/Money";
import { ReportPage } from "../../ui/templates";
import { useTableMoney } from "./nb";
import { useMoreSource } from "./load";

/** X11: every loan and advance, and what is still owed. */
export function LoansReportScreen() {
  const { loans: r, loansExplain, loanExplain } = useMoreSource();
  const m = useTableMoney();
  const { t } = useLocale();
  const max = r.rows.reduce((a, x) => x.balance > a ? x.balance : a, 0n);
  return (
    <ReportPage title={t("swReports.lrTitle")}
      period={t("swReports.shAsOf")}
      figure={{ label: t("swReports.lrStillOwed"),
        value: <Money value={r.outstanding} size="lg" tween={false} />,
        explanation: loansExplain }}
      explain={(i, c) => c === 5 ? loanExplain[r.rows[i]?.ref ?? ""]
        : undefined}
      columns={[{ label: t("swReports.shPerson") },
        { label: t("swReports.shType") },
        { label: t("swReports.shStatus") },
        { label: t("swReports.lrBorrowed"), end: true },
        { label: t("swReports.lrInstalment"), end: true },
        { label: t("swReports.lrBalance"), end: true }]}
      rows={r.rows.map((x) => [x.name, `${x.kind} ${x.ref}`, x.statusText,
        m(x.principal), m(x.instalment), m(x.balance)])}
      bars={r.rows.map((x) => max === 0n ? 0
        : Number(x.balance * 1000n / max))}
      csvName="loans-2026-10-27.csv"
      note={t("swReports.lrNote", {
        active: t("swReports.lrActive", { count: r.active }),
        repaid: t("swReports.lrRepaid", { count: r.repaid }),
        note: r.note })} framed />
  );
}
