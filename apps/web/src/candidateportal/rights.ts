import type { Rights } from "../recruiting/access";
import type { FeatureOn } from "../feature-switch/mirror";
import { candEnabled } from "./switch";

/**
 * May this seat create, show or stop a candidate's private link? Only
 * HR, only with the candidate portal on, and only on a candidate the
 * seat may open at all (recruiting/access.ts: `open`). The General
 * manager sees the candidate but cannot issue links (`edit` is HR's).
 */
export function mayIssueCandLink(
  s: { featureOn: FeatureOn; role: string },
  rights: Pick<Rights, "open" | "edit">,
): boolean {
  return candEnabled(s) && s.role === "hr" && rights.open && rights.edit;
}
