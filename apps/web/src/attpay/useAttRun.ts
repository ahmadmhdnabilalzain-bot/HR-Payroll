import { useMemo } from "react";
import { useDemo } from "../demo/state";
import { payPolicyOf } from "../hrflags/state";
import type { AttRun } from "../payfx/attendance";
import { loadPayFx, payfxIfLoaded } from "../payfx/load";
import { attendanceDaysOf } from "./collect";
import { attPolicyOf } from "./state";

/** The run month's attendance effect, from the engine chunk. */
export function useAttRun(): AttRun | null {
  const fx = payfxIfLoaded();
  if (fx === null) void loadPayFx();
  const { data, state } = useDemo();
  const policy = attPolicyOf(state);
  const cutoff = payPolicyOf(state).cutoffDay;
  return useMemo(() => fx === null ? null
    : fx.attendance(attendanceDaysOf(data, state), policy, cutoff),
  [fx, data, state.clockEvents, state.shortNotes, state.absences,
    state.requests, state.decided, state.shifts, state.absencePolicy,
    policy.shortDay, policy.graceMinutes, policy.extraHours, cutoff]);
}

