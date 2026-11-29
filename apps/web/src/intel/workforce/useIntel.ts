import { useMemo } from "react";
import { useDemo } from "../../demo/state";
import type { IntelOp } from "../../demo/intel-state";
import { personFor } from "../../demo/time-off";
import { useToast } from "../../ui/Toast";
import type { Who } from "./access";
import type { Ctx } from "./whatif";

/**
 * What every screen of the module reads: the people seed, the tenant's
 * settings, who is looking and one way to change things (a step goes
 * through the demo's reducer, so it is audited, and the toast confirms
 * it). Nothing here touches the live organisation.
 */
export function useIntel() {
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const who: Who = { role: state.role, readOnly: state.readOnly };
  const seed = data.workforce.seed;
  const ctx: Ctx = useMemo(() => ({ asOf: seed.asOf,
    regulatedRolesOn: state.intel.settings.regulatedRolesOn,
    unusedLeaveDays: data.workforce.unusedLeaveDays }),
  [seed.asOf, state.intel.settings.regulatedRolesOn, data.workforce]);
  const actor = personFor(data, state.role);
  const run = (op: IntelOp, said: string, undo?: IntelOp): void => {
    dispatch({ type: "intel", ...op });
    toast.show(said, undo === undefined ? undefined
      : () => dispatch({ type: "intel", ...undo }));
  };
  return { data, seed, asOf: seed.asOf, intel: state.intel,
    settings: state.intel.settings, who, ctx, actor, run,
    people: new Map(seed.people.map((p) => [p.id, p])) };
}
