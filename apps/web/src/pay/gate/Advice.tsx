import { useDemo } from "../../demo/state";
import { useRunDetail } from "../../demo/useRunDetail";
import { formatDate, formatList } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { Money } from "../../ui/Money";
import { Card } from "../../ui/kit";
import s from "./gate.module.css";
import { ReportPage } from "../../ui/templates";
import { useCellMoney as useMoney } from "./cell-money";

/**
 * R12: the payment advice behind the salary file, one line per person,
 * to print. It reads the file's own lines, so its total is the Pay
 * step's. A salary held by choice is out of the file and named below.
 */
export function Advice() {
  const { state } = useDemo();
  const { lang, t } = useLocale();
  const { m } = useMoney();
  const d = useRunDetail();
  const f = d.file;
  const held = new Map(state.salaryHolds.map((h) => [h.employeeId, h]));
  const onHold = d.people.filter((p) => held.has(p.id) && !p.inFile)
    .map((p) => p.name);
  const out = d.people.filter((p) => !p.inFile && !held.has(p.id))
    .map((p) => p.name);
  const dated = formatDate(f.dated, lang);
  const rows = f.records.map((r) => {
    return [r.name, r.account, m(r.total), dated, t("swPay.advPay")];
  });
  const heldCount = onHold.length;
  return (
    <Card variant="flat" pad="none" className={s.tableCard}>
    <ReportPage title={t("swPay.advTitle")}
      period={t("swPay.advPeriod", { file: f.fileName, bank: f.bank })}
      figure={{ label: t("swPay.advFigure", { count: f.people }),
        value: <Money value={f.total} size="lg" tween={false} /> }}
      columns={[{ label: t("swPay.shPerson") },
        { label: t("swPay.advAccount") },
        { label: t("swPay.shAmount"), end: true },
        { label: t("swPay.advValueDate") }, { label: t("swPay.advAdvice") }]}
      rows={rows} csvName="salary-file-list-2026-10.csv"
      note={[t("swPay.advNoteLine"), out.length === 0 ? ""
        : t("swPay.advNoteOut", { count: out.length,
          names: formatList(out, lang) }),
      heldCount === 0 ? "" : t("swPay.advNoteHeld", { count: heldCount,
        names: formatList(onHold, lang) }),
      t("swPay.advNoteBank")]
        .filter((x) => x !== "").join(" ")} />
    </Card>
  );
}
