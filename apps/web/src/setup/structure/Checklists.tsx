import { hrefOf } from "../../demo/route";
import { useLocale } from "../../i18n/LocaleProvider";
import { FilterList, RecordTabs } from "../../ui/templates";
import type { StructureData } from "./data";
import { NotFound, Rows } from "./ui";

export function ChecklistsList(p: { d: StructureData }) {
  const { t } = useLocale();
  return (
    <FilterList title={t("swSetup.ckTitle")}
      lede={t("swSetup.ckLede")}
      rows={p.d.checklists} rowKey={(c) => c.id}
      rowHref={(c) => hrefOf("setup", "structure", "checklists", c.id)}
      searchText={(c) => `${c.name} ${c.steps.map((x) => x.label)}`}
      columns={[
        { key: "n", label: t("swSetup.ckColChecklist"),
          render: (c) => c.name },
        { key: "s", label: t("swSetup.shSteps"), end: true,
          render: (c) => String(c.steps.length) },
        { key: "u", label: t("swSetup.ckColInUse"), end: true,
          render: (c) => t("swSetup.ckInUseN", { count: c.usedBy }) }]}
      empty={t("swSetup.ckEmpty")} />
  );
}

export function ChecklistRecord(p: { d: StructureData; id: string }) {
  const { t } = useLocale();
  const c = p.d.checklists.find((x) => x.id === p.id);
  if (c === undefined) return <NotFound label={t("swSetup.ckTitle")}
    back={hrefOf("setup", "structure", "checklists")} />;
  const owners = new Set(c.steps.map((x) => x.ownerText)).size;
  return (
    <RecordTabs title={c.name}
      lede={t("swSetup.ckLedeRecord", { anchor: c.anchor })}
      back={{ label: t("swSetup.ckTitle"),
        href: hrefOf("setup", "structure", "checklists") }}
      stats={[{ label: t("swSetup.shSteps"), value: String(c.steps.length) },
        { label: t("swSetup.ckOwners"), value: String(owners) },
        { label: t("swSetup.ckInUseNow"), value: String(c.usedBy) }]}
      tabs={[{ id: "steps", label: t("swSetup.shSteps"), render: () => (
        <Rows label={t("swSetup.shSteps")} rows={c.steps.map((x) => ({ key:
          x.key,
          title: x.label, help: x.ownerText,
          value: x.display.due }))} />) }]} />
  );
}
