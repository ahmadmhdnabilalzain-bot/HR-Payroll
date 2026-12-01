/**
 * The six hiring extras (stages, internal job board, job boards, video
 * links, candidate tags, background-check provider link). Every one is
 * OFF by default: a client copy turns on what it buys, and the sample
 * company's pages, goldens and headline figures never move until a
 * person switches one on in Setup.
 *
 * The navigation registry has no state in hand, so the switch slice
 * writes the current switches here whenever they change and
 * `hireplusAreaOn` reads them (the same pattern as talentx/switch).
 * Area ids of these features start with "hireplus.<feature id>.".
 */
export type HirePlusId = "stages" | "internal" | "boards" | "video" |
  "tags" | "verifylink";

export const HIREPLUS_IDS: readonly HirePlusId[] = ["stages", "internal",
  "boards", "video", "tags", "verifylink"];

export type HirePlusOn = Record<HirePlusId, boolean>;

export const HIREPLUS_OFF: HirePlusOn = { stages: false, internal: false,
  boards: false, video: false, tags: false, verifylink: false };

let current: HirePlusOn = { ...HIREPLUS_OFF };

export function mirrorHireplus(on: HirePlusOn): void {
  current = { ...on };
}

export const hireplusOn = (id: HirePlusId): boolean => current[id];

/** Areas: "hireplus.<feature>.<name>" are on only while the feature is.
 * "hireplus.setup" (the switches page) is always listed. */
export function hireplusAreaOn(areaId: string): boolean {
  const [head, feature] = areaId.split(".");
  if (head !== "hireplus") return true;
  if (!HIREPLUS_IDS.includes(feature as HirePlusId)) return true;
  return current[feature as HirePlusId];
}

/** Tests: back to everything off. */
export function resetHireplus(): void {
  current = { ...HIREPLUS_OFF };
}
