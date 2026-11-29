import type {
  OkrCheckIn,
  OkrConfidence,
  OkrCycle,
  OkrInitiative,
  OkrKeyResult,
  OkrLevel,
  OkrObjective,
  OkrReview,
  OkrSeed,
  OkrSource,
  OkrTheme,
  OkrUnit,
} from "@payroll/demo-data";

/** OKRs: the seed (cycles, objectives, key results, check-ins). */
export type {
  OkrCheckIn,
  OkrConfidence,
  OkrCycle,
  OkrInitiative,
  OkrKeyResult,
  OkrLevel,
  OkrObjective,
  OkrReview,
  OkrSeed,
  OkrSource,
  OkrTheme,
  OkrUnit,
};

export interface OkrData {
  seed: OkrSeed;
  /** The department head who owns each department's objectives. */
  heads: Readonly<Record<string, string>>;
  /** A source's value now (Goals and KPIs, the staff list), or null. */
  live(source: OkrSource): number | null;
  /** Where a source's number comes from, in words. */
  sourceName(source: OkrSource): string;
}
