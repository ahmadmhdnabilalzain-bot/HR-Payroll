import { use, useMemo } from "react";
import { loadRunSource } from "./data/run-load";
import type { RunDetail } from "./data/run-types";
import { heldOutIds } from "../payfx/hold";
import { cutsOf } from "../payfx/selpay";
import { loadPayFx, payfxIfLoaded } from "../payfx/load";
import { useDemo } from "./state";

/**
 * The pay run in detail for the current demo state (the IBANs entered
 * so far, and any salary hold: a held person leaves the file and joins
 * "held out", rebuilt through the same engine and file code). Suspends
 * on first use while the chunk loads.
 */
export function useRunDetail(): RunDetail {
  const source = use(loadRunSource());
  const fx = payfxIfLoaded();
  if (fx === null) void loadPayFx();
  const { state, data } = useDemo();
  const held = useMemo(() => new Map(state.salaryHolds.filter((h) =>
    heldOutIds(data, state).includes(h.employeeId))
    .map((h) => [h.employeeId, h.reason])), [state, data]);
  const cuts = useMemo(() => cutsOf(data, state), [state.selPay, data]);
  return useMemo(() => fx === null || (held.size === 0 && cuts.size === 0)
    ? source.at(state.ibans) : cuts.size > 0
      ? fx.splitRun(state.ibans, held, cuts)
      : fx.holdRun(state.ibans, held),
  [source, fx, state.ibans, held, cuts]);
}
