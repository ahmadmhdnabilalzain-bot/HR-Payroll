import type { Zone, ZoneDay } from "./port";

/**
 * FICTIONAL sample building data: four zones, the weekdays of the four
 * weeks before the given day. The shape is a pattern, not a recording:
 * each zone has a peak (percent of its seats) per weekday and a small
 * fixed wobble per week. B3 is quiet in the middle of the week on
 * purpose. Nothing here is a person.
 */
export const SAMPLE_ZONES: readonly Zone[] = [
  { id: "A2", label: "A2 Open floor", capacity: 60 },
  { id: "B3", label: "B3 Project floor", capacity: 40 },
  { id: "C1", label: "C1 Meeting rooms", capacity: 24 },
  { id: "L0", label: "L0 Lobby and reception", capacity: 20 },
];

/** Peak percent of seats, Monday to Friday. */
const PEAK_PCT: Readonly<Record<string, readonly number[]>> = {
  A2: [70, 85, 80, 75, 45], B3: [35, 55, 20, 25, 15],
  C1: [40, 60, 55, 50, 25], L0: [50, 60, 55, 55, 40] };

/** kWh a zone uses with nobody in it, and per average person. */
const BASE_KWH: Readonly<Record<string, number>> = { A2: 180, B3: 140,
  C1: 60, L0: 50 };
const KWH_PER_PERSON = 2;

/** Percentage points added to each week's peak (week 0 is the oldest). */
const WOBBLE = [0, 3, -2, 1] as const;

const weekdayOf = (iso: string): number =>
  new Date(`${iso}T00:00:00Z`).getUTCDay();

const addDays = (iso: string, n: number): string => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

export function sampleDays(asOf: string): ZoneDay[] {
  const out: ZoneDay[] = [];
  for (let back = 27; back >= 1; back--) {
    const day = addDays(asOf, -back);
    const wd = weekdayOf(day);
    if (wd === 0 || wd === 6) continue;
    const week = Math.floor((27 - back) / 7);
    for (const z of SAMPLE_ZONES) {
      const pct = PEAK_PCT[z.id]![wd - 1]! + WOBBLE[week]!;
      const peak = Math.round(z.capacity * pct / 100);
      const average = Math.round(peak * 7 / 10);
      out.push({ zone: z.id, day, average, peak,
        kwh: BASE_KWH[z.id]! + KWH_PER_PERSON * average });
    }
  }
  return out;
}
