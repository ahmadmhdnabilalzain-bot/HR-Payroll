/**
 * The two Engagement extras (polls, and recognition points with rewards)
 * are OFF in the sample company. The navigation registry has no state in
 * hand (its functions take only a role), so the switch slice writes the
 * current switches here whenever they change, and `xtraAreaOn` reads them
 * (the same pattern as talentx/switch/mirror.ts). Tests reset it.
 */
export type XtraId = "polls" | "points";

export const XTRA_IDS: readonly XtraId[] = ["polls", "points"];

export type XtraOn = Record<XtraId, boolean>;

/** Off by default: nothing of the two extras shows until a switch is on. */
export const XTRA_OFF: XtraOn = { polls: false, points: false };

let current: XtraOn = { ...XTRA_OFF };

export function mirrorXtra(on: XtraOn): void {
  current = { ...on };
}

/** Area ids start with their feature id and a dot: "polls.list". */
export function xtraAreaOn(areaId: string): boolean {
  const id = areaId.split(".", 1)[0] as XtraId;
  return !XTRA_IDS.includes(id) || current[id];
}

export const xtraOn = (id: XtraId): boolean => current[id];

/** Tests: back to everything off. */
export function resetXtra(): void {
  current = { ...XTRA_OFF };
}
