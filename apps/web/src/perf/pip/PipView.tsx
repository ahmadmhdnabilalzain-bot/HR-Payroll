import type { ViewProps } from "../../kernel/ui";
import { useDemo } from "../../demo/state";
import { Outside } from "../../shell/Outside";
import { PerfGate } from "../switches/Gate";
import { PipDetail } from "./PipDetail";
import { PipList } from "./PipList";

/** The seats the plans list is open to (the area's `roles` in module.ts).
 * The shell's route guard does not check one-segment routes such as this
 * one, so the list checks it here. A single plan is checked by its own
 * rule (PipDetail: the employee, their manager, HR and the GM). */
const LIST_ROLES: readonly string[] = ["hr", "gm", "manager"];

/** `#/perf-pip` and `#/perf-pip/<planId>`, behind the feature's switch. */
export function PipView(p: ViewProps) {
  const { state } = useDemo();
  const [id] = p.rest;
  const listOpen = !state.readOnly && LIST_ROLES.includes(state.role);
  return (
    <PerfGate id="pip">
      {id !== undefined ? <PipDetail id={id} />
        : listOpen ? <PipList /> : <Outside />}
    </PerfGate>
  );
}
