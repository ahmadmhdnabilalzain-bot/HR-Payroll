import type { ReactNode } from "react";
import { useLocale } from "../../i18n/LocaleProvider";
import { createT, type T } from "../../i18n/t";
import type { RecordTab } from "../../ui/templates";
import { ClearanceStat, ExitPanel } from "./Exit";
import { LeaverKnowledge } from "./Knowledge";
import { intelStore } from "./state";

/**
 * What the leaver's record gains when the exit modules are on: a
 * clearance figure beside the settlement date and two tabs. Read from
 * the store when the record draws (the record re-draws when the demo
 * state changes), so a module that is off leaves nothing behind.
 */
export function intelDueValue(id: string, due: string): ReactNode {
  return intelStore.get().settings.flags["exit.regulated"]
    ? <>{due}<br /><ClearanceLine id={id} /></>
    : due;
}

function ClearanceLine(p: { id: string }) {
  const { t } = useLocale();
  return <small>{t("swIntelPeople.tabsClearance")} <ClearanceStat id={p.id} />
  </small>;
}

/** `t` defaults to English for a caller that has none to hand. */
export function intelLeaverTabs(id: string,
  t: T = createT("en")): RecordTab[] {
  const f = intelStore.get().settings.flags;
  return [
    ...(f["exit.regulated"] ? [{ id: "exit-steps",
      label: t("swIntelPeople.tabsExitSteps"),
      render: () => <ExitPanel id={id} /> }] : []),
    ...(f["exit.knowledge"] ? [{ id: "knowledge",
      label: t("swIntelPeople.tabsKnowledge"),
      render: () => <LeaverKnowledge id={id} /> }] : []),
  ];
}
