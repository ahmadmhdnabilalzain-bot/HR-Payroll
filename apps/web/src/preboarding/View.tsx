import type { ViewProps } from "../views";
import { Board } from "./Board";

/** `#/preboarding/board`: the HR progress board (the only page). */
export function PreboardingView(_p: ViewProps) {
  return <Board />;
}
