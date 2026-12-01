import type { ViewProps } from "../views";
import { B3Gate } from "../b3/Gate";
import { Board } from "./Board";

/** `#/preboarding/board`: the HR progress board (the only page). Off
 * until its Setup switch is on: a typed route shows "not on". */
export function PreboardingView(_p: ViewProps) {
  return <B3Gate feature="preboarding"><Board /></B3Gate>;
}
