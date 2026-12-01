import { Money } from "../../ui/Money";
import { useLocale } from "../../i18n/LocaleProvider";
import { ReportPage } from "../../ui/templates";
import { useExtras } from "../../demo/data/payroll-extras-load";
import { useCellMoney as useMoney } from "../../pay/gate/cell-money";

/** X06: October by pay element, against September. */
export function Elements() {
  const src = useExtras();
  const { t } = useLocale();
  const r = src.elements;
  const { m, signed } = useMoney();
  const kind = (ty: string): string => ty === "earning"
    ? t("swReports.elEarning") : t("swReports.elDeduction");
  const rows = r.rows.map((x) => x.computed
    ? [x.label, kind(x.type),
      m(x.october), m(x.september),
      x.change === 0n ? t("swReports.elNoChange") : signed(x.change),
      x.display.people]
    : [x.label, kind(x.type),
      x.display.october, x.display.september, x.display.change,
      x.display.people]);
  const most = r.rows.reduce((n, x) => x.october > n ? x.october : n, 0n);
  return (
    <ReportPage title={t("swReports.elTitle")} period={r.period}
      figure={{ label: t("swReports.elFigure"),
        value: <Money value={r.earningsOctober} size="lg" tween={false} />,
        explanation: src.elementsExplain }}
      columns={[{ label: t("swReports.elColElement") },
        { label: t("swReports.elColType") },
        { label: t("swReports.elColOct"), end: true },
        { label: t("swReports.elColSep"), end: true },
        { label: t("swReports.elColChange"), end: true },
        { label: t("swReports.elColPeople") }]}
      rows={rows}
      bars={r.rows.map((x) => most === 0n ? 0
        : Number(x.october * 1000n / most))}
      csvName="pay-elements-2026-10.csv" note={r.note}
      framed />
  );
}
