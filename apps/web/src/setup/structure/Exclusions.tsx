import { useLocale } from "../../i18n/LocaleProvider";
import type { MessageKey } from "../../i18n/t";
import { FilterList } from "../../ui/templates";
import type { StructureData } from "./data";
import { Status, type Tone } from "./ui";

const WORD: Record<string, [MessageKey, Tone]> = {
  "not-computed": ["swSetup.exNotComputed", "warn"],
  "not-applicable": ["swSetup.exNotApplicable", "none"],
  "held-out": ["swSetup.exHeldOut", "danger"],
  "outside-run": ["swSetup.exOutsideRun", "none"],
  probation: ["swSetup.exUnpaid", "none"],
};

/** S17: what the October run leaves out or holds back, and why. */
export function Exclusions(p: { d: StructureData }) {
  const { d } = p;
  const { t } = useLocale();
  return (
    <FilterList title={t("swSetup.exTitle")}
      lede={t("swSetup.exLede")}
      rows={d.exclusions} rowKey={(r) => r.id}
      searchText={(r) => `${r.name} ${r.element} ${r.reason}`}
      segments={[{ id: "all", label: t("swSetup.shAll"), match: () => true },
        { id: "pension", label: t("swSetup.exPension"),
          match: (r) => r.element === "Pension" },
        { id: "gratuity", label: t("swSetup.exGratuity"),
          match: (r) => r.element.startsWith("End-of") },
        { id: "other", label: t("swSetup.exOther"),
          match: (r) => r.element !== "Pension" &&
            !r.element.startsWith("End-of") }]}
      columns={[
        { key: "n", label: t("swSetup.shPerson"),
          render: (r) => r.display.who },
        { key: "e", label: t("swSetup.exColItem"),
          render: (r) => r.element },
        { key: "k", label: t("swSetup.shStatus"), render: (r) => {
          const hit = WORD[r.kind];
          return <Status tone={hit?.[1] ?? "none"}>
            {hit === undefined ? r.kind : t(hit[0])}</Status>; } },
        { key: "r", label: t("swSetup.exColWhy"),
          render: (r) => r.reason }]}
      empty={t("swSetup.exEmpty")} />
  );
}
