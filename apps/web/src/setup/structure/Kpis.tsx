import { useLocale } from "../../i18n/LocaleProvider";
import { RecordTabs } from "../../ui/templates";
import type { StructureData } from "./data";
import { Rows, Status } from "./ui";

/** S06: the goals departments pick from, and the periods they are
 * scored in. */
export function Kpis(p: { d: StructureData }) {
  const { d } = p;
  const { t } = useLocale();
  const open = d.periods.filter((x) => x.status === "Open").length;
  return (
    <RecordTabs title={t("swSetup.kpTitle")}
      lede={t("swSetup.kpLede")}
      stats={[{ label: t("swSetup.kpGoals"),
        value: String(d.kpis.length) },
      { label: t("swSetup.kpPeriods"), value: String(d.periods.length) },
      { label: t("swSetup.kpOpenNow"), value: String(open) }]}
      tabs={[
        { id: "library", label: t("swSetup.kpLibrary"), render: () => (
          <Rows label={t("swSetup.kpLibrary")}
            empty={t("swSetup.kpLibraryEmpty")}
            rows={d.kpis.map((k) => ({ key: k.id, title: k.title,
              help: t("swSetup.kpHelp", { dept: k.departmentText,
                target: k.display.target }),
              value: t("swSetup.kpSetFor",
                { n: k.display.assigned }) }))} />) },
        { id: "periods", label: t("swSetup.kpPeriods"), render: () => (
          <Rows label={t("swSetup.kpPeriods")}
            empty={t("swSetup.kpPeriodsEmpty")}
            rows={d.periods.map((x) => ({ key: x.id, title: x.name,
              help: t("swSetup.kpPeriodHelp", { period: x.display.period,
                closes: x.display.closes }),
              value: (
                <Status tone={x.status === "Open" ? "ok" : "none"}>
                  {x.status === "Open" ? t("swSetup.kpOpen")
                    : x.status === "Closed" ? t("swSetup.kpClosed")
                      : x.status}</Status>) }))} />) }]} />
  );
}
