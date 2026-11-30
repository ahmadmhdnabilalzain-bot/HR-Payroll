import { useState } from "react";
import { useDemo } from "../../demo/state";
import { personFor } from "../../demo/time-off";
import { cycleChoices, DEFAULT_CYCLE, type CycleChoice } from "./source";
import type { Stamp } from "./state";

/** Who is acting, their role and the demo's date. */
export function useStamp(): Stamp {
  const { data, state } = useDemo();
  return { by: personFor(data, state.role), role: state.role,
    on: data.people.asOf };
}

/** The cycles to choose from and the one chosen (the mid-year first). */
export function useCycle(): { choices: CycleChoice[]; cycleId: string;
  setCycle(id: string): void } {
  const { data, state } = useDemo();
  const choices = cycleChoices(data, state);
  const [picked, setCycle] = useState<string | null>(null);
  const cycleId = picked ?? (choices.find((c) => c.id === DEFAULT_CYCLE) ??
    choices[0])?.id ?? DEFAULT_CYCLE;
  return { choices, cycleId, setCycle };
}
