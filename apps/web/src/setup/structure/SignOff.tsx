import { useLocale } from "../../i18n/LocaleProvider";
import { FilterList } from "../../ui/templates";
import { Money } from "../../ui/Money";
import type { StructureData } from "./data";

/** S05: who signs off each kind of request, and above what amount. */
export function SignOff(p: { d: StructureData }) {
  const { t } = useLocale();
  return (
    <FilterList title={t("swSetup.soTitle")}
      lede={t("swSetup.soLede")}
      rows={p.d.levels} rowKey={(l) => l.ruleId}
      searchText={(l) => l.label + " " +
        l.steps.map((x) => x.who).join(" ")}
      columns={[
        { key: "n", label: t("swSetup.shRequest"), render: (l) => l.label },
        { key: "l", label: t("swSetup.soColLimit"), end: true,
          render: (l) => l.threshold === null ? t("swSetup.soNoLimit") : (
            <span>{l.display.threshold.replace(/\s*AED.*$/, "")}{" "}
              <Money value={l.threshold} size="sm" /></span>) },
        { key: "r", label: t("swSetup.soColSignedOff"), render: (l) => {
          const last = l.steps.at(-1)!;
          const first = l.steps.find((x) => x.action === "prepares");
          return first === undefined ? last.who
            : t("swSetup.soPrepares", { who: last.who,
              preparer: first.who }); } }]}
      empty={t("swSetup.soEmpty")} />
  );
}
