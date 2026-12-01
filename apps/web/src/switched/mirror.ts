import type { AreaRoute } from "../nav/types";

/**
 * The Setup switches of the three switched features (directory sync,
 * chat and messaging notices, signature providers). All three are OFF
 * by default. This is the talentx pattern (talentx/switch/mirror.ts),
 * generalised to these three features: the navigation registry has no
 * state in hand, so the demo store writes the current switches here
 * whenever they change (`mirrorSwitched`, called by the demo provider),
 * and `switchedAreaOn` reads them.
 *
 * Writing the same value twice is harmless. The default is OFF, so a
 * screen rendered before the store has spoken shows no switched page.
 */
export const SWITCHED = ["directory-sync", "notice-channels",
  "esign-provider"] as const;

export type SwitchedId = (typeof SWITCHED)[number];

export type SwitchedOn = Record<SwitchedId, boolean>;

export const SWITCHED_OFF: SwitchedOn = { "directory-sync": false,
  "notice-channels": false, "esign-provider": false };

let current: SwitchedOn = { ...SWITCHED_OFF };

export function mirrorSwitched(on: SwitchedOn): void {
  current = { ...on };
}

export const switchedOn = (id: SwitchedId): boolean => current[id];

/** Tests: back to everything off. */
export function resetSwitched(): void {
  current = { ...SWITCHED_OFF };
}

/**
 * Navigation: a page of a switched feature is listed only while its
 * switch is on. The feature's Setup page (route rest `setup`) is the
 * one entry that stays listed, because it is where the switch is.
 * Areas of every other section are never touched by this.
 */
export function switchedAreaOn(route: AreaRoute | ((...a: never[]) => unknown)):
  boolean {
  if (typeof route === "function") return true;
  const id = SWITCHED.find((x) => x === route.section);
  if (id === undefined || current[id]) return true;
  return route.rest?.[0] === "setup";
}
