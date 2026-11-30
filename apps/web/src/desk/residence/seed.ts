/**
 * The demo's own residence settings, shown as "demo setting" until the
 * company enters its own, and a few FICTIONAL sample trips, declared by
 * the people named. The numbers are made up to show the alert steps;
 * they are not any rule.
 */
export const DEMO_SETTING = {
  limit: 180,
  steps: [90, 60, 30],
  look: 365,
  /** Count the leaving day and the return day both as days away. */
  edges: false,
} as const;

export interface SeedTrip {
  ref: string;
  personId: string;
  from: string;
  /** Null: the person is still away. */
  to: string | null;
}

export const SEED_TRIPS: readonly SeedTrip[] = [
  { ref: "seed-1", personId: "emp-018", from: "2026-01-10",
    to: "2026-03-01" },
  { ref: "seed-2", personId: "emp-018", from: "2026-06-01",
    to: "2026-07-21" },
  { ref: "seed-3", personId: "emp-005", from: "2026-02-01",
    to: "2026-04-12" },
  { ref: "seed-4", personId: "emp-005", from: "2026-08-01",
    to: "2026-09-25" },
  { ref: "seed-5", personId: "emp-010", from: "2026-03-01",
    to: "2026-05-15" },
  { ref: "seed-6", personId: "emp-010", from: "2026-08-10", to: null },
  { ref: "seed-7", personId: "emp-012", from: "2026-09-01",
    to: "2026-09-21" },
  { ref: "seed-8", personId: "emp-025", from: "2025-11-15",
    to: "2026-03-15" },
  { ref: "seed-9", personId: "emp-025", from: "2026-06-01",
    to: "2026-08-08" },
];
