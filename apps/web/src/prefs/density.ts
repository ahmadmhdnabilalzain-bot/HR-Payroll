/**
 * Density: how much room a list, grid or table gives each row. A
 * personal choice, kept per signed-in person in localStorage (every
 * read and write guarded: private windows and blocked storage fall back
 * to comfortable). The sizes are CSS tokens (prefs/density.css), so a
 * screen follows by using `var(--row-h)`, not by asking this module.
 */
export type Density = "comfortable" | "compact";

export const DENSITIES: readonly Density[] = ["comfortable", "compact"];

export const DEFAULT_DENSITY: Density = "comfortable";

/** The smallest hit area on a touch screen (WCAG 2.2 target size). */
export const TOUCH_MIN_PX = 44;

/** Row pitch in px for a density; touch never goes under 44. */
export function rowPitch(d: Density, coarse: boolean): number {
  const base = d === "compact" ? 40 : 56;
  return coarse ? Math.max(base, TOUCH_MIN_PX) : base;
}

/** The grid's row pitch: tighter than a list row, a text input inside. */
export function gridPitch(d: Density, coarse: boolean): number {
  const base = d === "compact" ? 24 : 40;
  return coarse ? Math.max(base, TOUCH_MIN_PX) : base;
}

export const isDensity = (v: unknown): v is Density =>
  v === "comfortable" || v === "compact";

/** One key per signed-in person: role, and who when not the persona. */
export const densityKey = (role: string, meId: string | null): string =>
  `density:${role}:${meId ?? "-"}`;

export interface Store {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
}

const browserStore = (): Store | null => {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
};

export function readDensity(key: string, store: Store | null =
  browserStore()): Density {
  try {
    const v = store?.getItem(key);
    return isDensity(v) ? v : DEFAULT_DENSITY;
  } catch {
    return DEFAULT_DENSITY;
  }
}

/** True when the choice was kept; false when storage refused it. */
export function writeDensity(key: string, d: Density, store: Store | null =
  browserStore()): boolean {
  try {
    if (store === null) return false;
    store.setItem(key, d);
    return true;
  } catch {
    return false;
  }
}

export const other = (d: Density): Density =>
  d === "compact" ? "comfortable" : "compact";
