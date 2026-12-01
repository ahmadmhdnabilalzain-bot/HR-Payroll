import { demoHash } from "../preboarding/token";
import { type CandSlice, type CandLink } from "./state";
import type { FeatureOnSlice } from "../feature-switch/mirror";
import { candEnabled } from "./switch";

/**
 * The candidate's link, or null. Null covers every refusal (switch off,
 * no such token, link stopped, link expired) so the page shows one
 * refusal without saying which check failed. Uses the demo's date only.
 */
export function openCandLink(
  s: Pick<CandSlice, "candLinks"> & FeatureOnSlice,
  token: string,
  today: string,
): CandLink | null {
  if (!candEnabled(s) || token.trim() === "") return null;
  const hash = demoHash(token);
  const link = s.candLinks.find((l) => l.tokenHash === hash);
  if (link === undefined || link.stopped) return null;
  return link.expiresOn < today ? null : link;
}
