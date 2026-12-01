import { HirePlusGate } from "../hireplus/Gate";
import { useDemo } from "../demo/state";
import type { ViewProps } from "../kernel/ui";
import { Outside } from "../shell/Outside";
import { maySee } from "./access";
import { InternalBoard } from "./Board";
import { InternalPosition } from "./Position";
import { InternalSettings } from "./Settings";

/**
 * `#/internal-jobs` (the board), `/<reqKey>` (one position) and
 * `/settings`. Every screen sits inside the hiring extras gate, so while
 * the switch is off a typed route shows the standard "not on" page. IT
 * has no page here.
 */
export function InternalView(p: ViewProps) {
  const { state } = useDemo();
  const [first] = p.rest;
  return (
    <HirePlusGate id="internal">
      {!maySee(state.role) ? <Outside /> : first === "settings" ?
        <InternalSettings /> : first === undefined ? <InternalBoard /> :
          <InternalPosition reqKey={first} />}
    </HirePlusGate>
  );
}
