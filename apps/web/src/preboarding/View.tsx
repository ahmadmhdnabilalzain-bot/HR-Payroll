import type { ViewProps } from "../views";
import { B3Gate } from "../b3/Gate";
import { Board } from "./Board";
import { Joiner } from "./Joiner";

/** `#/preboarding/join/<token>`: the joiner's private page, outside the
 * shell and outside the HR gate (Joiner checks the switch itself).
 * `#/preboarding/board`: the HR progress board, off until its Setup
 * switch is on: a typed route shows "not on". */
export function PreboardingView({ rest }: ViewProps) {
  if (rest[0] === "join") return <Joiner token={rest[1] ?? ""} />;
  return <B3Gate feature="preboarding"><Board /></B3Gate>;
}
