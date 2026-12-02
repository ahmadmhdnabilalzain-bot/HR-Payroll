import { useLocale } from "../../i18n/LocaleProvider";
import { FilterList } from "../../ui/templates";
import { Money } from "../../ui/Money";
import { useAuditData } from "./load";
import type { AuditData } from "./data";
import { useLiveRemedies } from "./live";
import { useMaskText } from "../../ui/mask";
import { remediesPdf } from "../../pdf/checks";
import { StatusChip, type KitTone } from "../../ui/kit";

type Row = AuditData["remedies"][number];

/** The tone of a remedy's pay status (the rules are unchanged). */
const remedyTone = (r: Row): KitTone => r.paidIn === "Not paid until fixed"
  ? "critical" : r.source !== "Salary file check" ? "attention"
    : r.open ? "neutral" : "positive";

/** X37: each payroll error, who found it, the fix and the run that pays. */
export function RemediesList(p: { d: AuditData }) {
  const { d } = p;
  const { t } = useLocale();
  const rows = useLiveRemedies(d.remedies);
  const mask = useMaskText();
  return (
    <FilterList<Row> title={t("swReports.rmTitle")}
      lede={t("swReports.rmLede", { note: mask(d.remedyNote) })}
      rows={rows} rowKey={(r) => r.id}
      pdf={(shown) => remediesPdf(shown, d.remedyNote)}
      searchText={(r) => `${r.personName} ${r.what} ${r.foundBy} ${r.source}`}
      segments={[{ id: "all", label: t("swReports.shAll"),
        match: () => true },
        { id: "fixed", label: t("swReports.rmSegCorrections"),
          match: (r) => r.source !== "Salary file check" },
        { id: "open", label: t("swReports.rmSegOpen"), match: (r) =>
          r.source === "Salary file check" }]}
      columns={[
        { key: "p", label: t("swReports.rmColWrong"), render: (r) => (
          <span>{r.personName}, {r.monthText}. {mask(r.what)}</span>) },
        { key: "f", label: t("swReports.rmColFoundBy"), render: (r) =>
          `${r.foundBy}, ${r.foundOn}` },
        { key: "x", label: t("swReports.rmColFix"),
          render: (r) => mask(r.fix) },
        { key: "a", label: t("swReports.rmColAmount"), end: true, render: (r) =>
          r.amount === null ? t("swReports.rmNoAmount")
            : <Money value={r.amount}
            size="sm" tween={false} /> },
        { key: "s", label: t("swReports.rmColPaysIn"), end: true,
          render: (r) => (
          <StatusChip tone={remedyTone(r)}>{r.paidIn}</StatusChip>) }]}
      empty={t("swReports.rmEmpty")} />
  );
}

export function RemediesScreen() {
  return <RemediesList d={useAuditData()} />;
}
