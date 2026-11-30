import { useMemo } from "react";
import { useDemo } from "../demo/state";
import { loadPayFx, payfxIfLoaded } from "../payfx/load";
import type { MidChangeIn, MidRun } from "../payfx/midmonth";
import { midPolicyOf } from "./state";

/** The run month's mid-month changes, from the engine chunk. */
export function useMidRun(): MidRun | null {
  const fx = payfxIfLoaded();
  if (fx === null) void loadPayFx();
  const { state } = useDemo();
  const policy = midPolicyOf(state);
  return useMemo(() => {
    if (fx === null) return null;
    const changes: MidChangeIn[] = state.midChanges.map((c) => ({
      id: c.id, employeeId: c.employeeId, newBasic: c.newBasic,
      newAllowances: c.newAllowances, effective: c.effective,
      signedOff: c.signedBy !== null }));
    return fx.midMonth(changes, policy);
  }, [fx, state.midChanges, policy]);
}
