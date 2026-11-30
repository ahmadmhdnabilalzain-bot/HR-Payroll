import type { Localized } from "../../demo/data/types";

/**
 * FICTIONAL sample data for the office-space page, standing for what a
 * company enters for itself. Standalone: nothing here is read from a
 * door, a badge, a network or a phone.
 */
export interface Zone {
  id: string;
  /** The branch's English name, as the people list spells it. */
  site: string;
  name: Localized;
  desks: number;
}

export const ZONES: readonly Zone[] = [
  { id: "z-ho-2e", site: "Head office, Abu Dhabi",
    name: { en: "Floor 2, east", ar: "الطابق الثاني، شرق" }, desks: 12 },
  { id: "z-ho-2w", site: "Head office, Abu Dhabi",
    name: { en: "Floor 2, west", ar: "الطابق الثاني، غرب" }, desks: 10 },
  { id: "z-ho-3", site: "Head office, Abu Dhabi",
    name: { en: "Floor 3", ar: "الطابق الثالث" }, desks: 8 },
  { id: "z-kh", site: "Khalidiya branch, Abu Dhabi",
    name: { en: "Branch floor", ar: "طابق الفرع" }, desks: 4 },
  { id: "z-ai", site: "Al Ain branch",
    name: { en: "Branch floor", ar: "طابق الفرع" }, desks: 4 },
];

/** The spare share kept on top of the peak, in per cent. */
export const SAMPLE_BUFFER = 10;

/** Office-day patterns the company entered for teams the app's own
 * work-from-home declarations do not cover: per cent of the team in
 * the office, Monday to Friday. A team in neither is read as in the
 * office every day and the page says so. */
export const TEAM_PATTERNS: Readonly<Record<string, readonly number[]>> = {
  "dept-exec": [100, 100, 100, 100, 75],
  "dept-retail": [100, 100, 100, 100, 100],
};
