import type { ViewProps } from "../views";
import { SetupPage } from "./SetupPage";
import { TeamPage } from "./TeamPage";

/**
 * `#/streaks/setup` (the two switches) and `#/streaks/team` (the team
 * list). Any other path shows the setup page.
 */
export function StreaksView(p: ViewProps) {
  return p.rest[0] === "team" ? <TeamPage /> : <SetupPage />;
}
