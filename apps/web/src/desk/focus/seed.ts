/**
 * FICTIONAL sample data for the focus page. Standalone: nothing here
 * is a real person's setting or a real person's pay.
 */
export interface FocusBlock {
  id: string;
  personId: string;
  /** 0 Monday to 4 Friday. */
  day: number;
  from: string;
  to: string;
}

/** Sample focus blocks people set for themselves in the demo. */
export const SEED_BLOCKS: readonly FocusBlock[] = [
  { id: "S1", personId: "emp-018", day: 1, from: "08:30", to: "10:00" },
  { id: "S2", personId: "emp-017", day: 1, from: "13:30", to: "15:00" },
  { id: "S3", personId: "emp-001", day: 2, from: "09:30", to: "11:00" },
  { id: "S4", personId: "emp-019", day: 0, from: "10:00", to: "12:00" },
];

/**
 * A sample grade-band hourly rate table, in fils. It stands for the
 * table a company enters for itself (a rate for a band of grades,
 * never an individual's pay). The page lets HR and the General manager
 * replace any rate.
 */
export const SAMPLE_RATES: Readonly<Record<number, number>> = {
  1: 4500, 2: 5500, 3: 6500, 4: 8000, 5: 10000,
  6: 12500, 7: 16000, 8: 20000, 9: 26000, 10: 35000,
};
