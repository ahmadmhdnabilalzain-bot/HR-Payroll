// NEEDS NATIVE REVIEW: no Arabic strings in this file.
/**
 * The four B6 time features (live reader sync, continuous location
 * punching, attendance streaks with the team board, mileage claims).
 * Each one keeps its own company switch in its state slice, and every
 * switch is OFF by default. The navigation registry has no state in
 * hand (its functions take only a role), so the switches are mirrored
 * here whenever they change, the same pattern as talentx/switch/mirror.ts.
 * With a switch off, its areas leave navigation, the All pages list,
 * and search, and its views answer "not on for your company".
 */
export type B6Id = "readers" | "location" | "streaks" | "board" | "mileage";

export const B6_IDS: readonly B6Id[] = ["readers", "location", "streaks",
  "board", "mileage"];

export type B6On = Record<B6Id, boolean>;

export const B6_OFF: B6On = { readers: false, location: false,
  streaks: false, board: false, mileage: false };

/** Area ids that belong to each feature (the area id is the key). */
const AREA_FEATURE: Readonly<Record<string, B6Id>> = {
  "time.readers": "readers",
  "time.reader-runs": "readers",
  "time.location-trail": "location",
  "time.location-trail-setup": "location",
  "me.location-trail": "location",
  "setup.streaks": "streaks",
  "time.streak-team": "board",
  "mileage.setup": "mileage",
};

/**
 * Route sections whose view answers "not on" while the switch is off.
 * Empty on purpose: each B6 page shows its own "switched off" state and
 * holds its own switch, so it is reached by URL only (navigation, All
 * pages and search hide it through `b6AreaOn`). Add a section here only
 * for a page that must not render at all while off.
 */
const SECTION_FEATURE: Readonly<Record<string, B6Id>> = {};

let current: B6On = { ...B6_OFF };

export function mirrorB6(on: B6On): void {
  current = { ...on };
}

/** The switches, read from the feature slices (a missing slice is off). */
export function b6FromState(s: {
  readerSync?: { on: boolean };
  locTrail?: { companyOn: boolean };
  streakOn?: boolean;
  boardOn?: boolean;
  mileageSettings?: readonly { enabled: boolean }[];
}): B6On {
  const streaks = s.streakOn === true;
  const last = s.mileageSettings?.at(-1);
  return {
    readers: s.readerSync?.on === true,
    location: s.locTrail?.companyOn === true,
    streaks,
    // The board needs both switches: it shows only when both are on.
    board: streaks && s.boardOn === true,
    mileage: last?.enabled === true,
  };
}

/** Area ids start with a feature's own id; an unlisted area is shown. */
export function b6AreaOn(areaId: string): boolean {
  const f = AREA_FEATURE[areaId];
  return f === undefined || current[f];
}

/** A route section a B6 feature owns is on only while its switch is. */
export function b6SectionOn(section: string): boolean {
  const f = SECTION_FEATURE[section];
  return f === undefined || current[f];
}

export const b6On = (id: B6Id): boolean => current[id];

/** Tests: back to everything off. */
export function resetB6(): void {
  current = { ...B6_OFF };
}
