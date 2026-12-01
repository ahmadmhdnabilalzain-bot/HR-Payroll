import type { DemoData } from "../demo/data/types";
import { digestOf } from "../lib/secrets";
import { linkLive, type PackTemplate, type PrePack, templateFor }
  from "./model";
import type { FeatureOnSlice } from "../feature-switch/mirror";
import { preEnabled, type PreSlice } from "./state";

/** The one template the demo uses for a joiner's pack. */
export function standardTemplate(): PackTemplate {
  return templateFor({ jobFamily: "general", nationality: "any" });
}

/**
 * The pack a joiner's link opens, or null. Null covers every refusal
 * (switch off, no such token, revoked, expired) so the page can show one
 * refusal without saying which check failed. Uses the demo's date only.
 */
export function openJoinerPack(
  s: Pick<PreSlice, "prePacks"> & FeatureOnSlice,
  token: string,
  today: string,
): PrePack | null {
  if (!preEnabled(s) || token.trim() === "") return null;
  const hash = digestOf(token);
  return s.prePacks.find((p) => p.tokenHash === hash
    && linkLive(p, today)) ?? null;
}

/** A joiner's name from the joiners list: their ids are checklist ids,
 * not employee ids, so `employee()` cannot be used for them. */
export const joinerName = (d: DemoData, joinerId: string): string =>
  d.moves.joiners().find((x) => x.id === joinerId)?.personName ?? joinerId;
