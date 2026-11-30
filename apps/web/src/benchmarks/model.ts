import type { Fils } from "@payroll/engine";

/**
 * Pay benchmarks (competitor gap 17): the client's OWN survey bands,
 * imported by CSV paste. Nothing is shipped and nothing is claimed as
 * market data. A band is monthly basic pay in AED (stored as whole
 * fils) for a grade and a job family, with the source label and the
 * date the client typed. Everything on screen is worked out from the
 * stored bands and the people seed, so there is no second copy.
 */

/** The family that matches every job family of a grade. */
export const ANY_FAMILY = "All";

/** What the demo's sample file says about itself, everywhere. */
export const SAMPLE_LABEL = "Sample data for the demo, not market data";

export interface Band {
  /** "5" (every sub-grade) or "5C" (one sub-grade), upper case. */
  grade: string;
  /** A department or job title as the client names it, or "All". */
  family: string;
  min: Fils;
  mid: Fils;
  max: Fils;
  source: string;
  /** ISO date of the survey, as typed. */
  date: string;
}

export type ImportMode = "replace" | "append";

export interface BmLog {
  seq: number;
  kind: "import" | "replace" | "clear";
  by: string;
  on: string;
  rows: number;
  sample: boolean;
}

export interface Benchmarks {
  bands: readonly Band[];
  /** The bands came from the demo's sample file. */
  sample: boolean;
  log: readonly BmLog[];
  seq: number;
}

export interface BenchmarksSlice {
  benchmarks: Benchmarks;
}

export const BENCHMARKS_INITIAL: BenchmarksSlice = {
  benchmarks: { bands: [], sample: false, log: [], seq: 0 } };

/** The key two rows share when they name the same grade and family. */
export const bandKey = (b: Pick<Band, "grade" | "family">): string =>
  `${b.grade.toUpperCase()}|${b.family.trim().toLowerCase()}`;

export const isAnyFamily = (family: string): boolean => {
  const f = family.trim().toLowerCase();
  return f === "all" || f === "*";
};

/** Limits that keep a paste small and a field one line. */
export const LIMITS = { rows: 500, chars: 200_000, family: 60,
  source: 80 } as const;
