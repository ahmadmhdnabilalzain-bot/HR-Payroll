import { useDemo } from "../../demo/state";
import { personFor } from "../../demo/time-off";
import type { CompetencyState } from "./selectors";

/** The competency state with the grades data beside it (the selectors
 * need both). Built on each render; nothing is stored. */
export function useCompState(): CompetencyState {
  const { data, state } = useDemo();
  return { ...state, grades: data.grades };
}

/** The person the current seat stands for (the grades data's id). */
export function useMeId(): string {
  const { data, state } = useDemo();
  return personFor(data, state.role);
}
