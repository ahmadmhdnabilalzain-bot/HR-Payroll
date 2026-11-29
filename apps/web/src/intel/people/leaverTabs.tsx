import type { ReactNode } from "react";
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
    ? <>{due}<br /><small>Clearance: <ClearanceStat id={id} /></small></>
    : due;
}

export function intelLeaverTabs(id: string): RecordTab[] {
  const f = intelStore.get().settings.flags;
  return [
    ...(f["exit.regulated"] ? [{ id: "exit-steps", label: "Exit steps",
      render: () => <ExitPanel id={id} /> }] : []),
    ...(f["exit.knowledge"] ? [{ id: "knowledge", label: "Knowledge",
      render: () => <LeaverKnowledge id={id} /> }] : []),
  ];
}
