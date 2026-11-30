import { useMemo } from "react";
import type { DedRun } from "../payfx/dedbasis";
import { loadPayFx, payfxIfLoaded } from "../payfx/load";
import type { DedPolicy } from "./model";

/** The run month's deductions under `policy`, from the engine chunk. */
export function useDedRun(policy: DedPolicy): DedRun | null {
  const fx = payfxIfLoaded();
  if (fx === null) void loadPayFx();
  const key = JSON.stringify(policy);
  return useMemo(() => fx === null ? null : fx.dedbasis(policy),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [fx, key]);
}
