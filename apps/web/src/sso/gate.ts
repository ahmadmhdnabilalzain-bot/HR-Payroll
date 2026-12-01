import { featureOn, type FeatureId } from "../feature-switch/mirror";
import { mayOpen } from "../nav/registry";
import type { AreaRoute } from "../nav/types";
import type { Viewer } from "../nav/seats";

/** The SSO page's route (nav/areas/setup-access.ts, area setup.sso). */
export const SSO_PAGE: AreaRoute = { section: "setup",
  rest: ["access", "sso"] };

/**
 * The Setup switch that turns single sign-on on for the company. It is
 * the master: with it off the page is refused and no sign-in option
 * shows. The id is added to FeatureId by the feature-switch worker; the
 * cast keeps this file compiling until then (the switch reads as off).
 */
export const SSO_FEATURE = "sso" as string as FeatureId;

export const ssoSwitchOn = (): boolean => featureOn(SSO_FEATURE);

/**
 * May this seat open the SSO page? Both the switch and the seat rule:
 * the shell's route guard (mayOpen) refuses a seat by URL, and the page
 * checks the same rule itself, so a deep link gets the same answer.
 */
export function ssoPageOpen(seat: Viewer): boolean {
  return ssoSwitchOn() && mayOpen(seat, SSO_PAGE);
}

/**
 * The sign-in screen offers the company account only when the switch is
 * on AND the company has set single sign-on on (the page's own setting).
 */
export const ssoSignInShown = (setting: { on: boolean }): boolean =>
  ssoSwitchOn() && setting.on;
