import type { ViewProps } from "../views";
import { useDemo } from "../demo/state";
import { FeatureGate } from "../feature-switch/Gate";
import { Outside } from "../shell/Outside";
import { Board } from "./Board";
import { Joiner } from "./Joiner";
import { seesPreboarding } from "./state";

/** `#/preboarding/join/<token>`: the joiner's private page, outside the
 * shell and outside the HR gate (Joiner checks the switch itself).
 * `#/preboarding/board`: the HR progress board. Like Projects, a seat
 * that may not open it sees the shell's "outside" page (the route guard
 * refuses it by URL first); then the board is off until its Setup
 * switch is on: a typed route shows "not on". */
export function PreboardingView({ rest }: ViewProps) {
  if (rest[0] === "join") return <Joiner token={rest[1] ?? ""} />;
  return <HrBoard />;
}

function HrBoard() {
  const { state } = useDemo();
  if (!seesPreboarding(state.role)) return <Outside />;
  return <FeatureGate feature="preboarding"><Board /></FeatureGate>;
}
