/**
 * The four performance extras: improvement plans, continuous feedback,
 * the competency framework and core values (build list rows "Performance
 * improvement plans", "Continuous feedback", "Competency framework",
 * "Core values"). Every one is OFF by default: its pages do not show and
 * its navigation entries are hidden until HR or the General manager
 * switches it on. Nothing of the sample company's pages moves.
 *
 * The navigation registry has no state in hand (its functions take only
 * a role), so the switch slice writes the current switches here whenever
 * they change, and `perfAreaOn` reads them. Writing the same value twice
 * is harmless. Same pattern as talentx/switch/mirror.ts.
 */
export type PerfId = "pip" | "feedback" | "competency" | "values";

export const PERF_IDS: readonly PerfId[] = ["pip", "feedback",
  "competency", "values"];

export type PerfOn = Record<PerfId, boolean>;

export const PERF_OFF: PerfOn = { pip: false, feedback: false,
  competency: false, values: false };

let current: PerfOn = { ...PERF_OFF };

export function mirrorPerf(on: PerfOn): void {
  current = { ...on };
}

/** Area ids start with their feature id and a dot: "pip.plans". An id
 * whose first part is not a feature (the Setup entry `perfsw.setup`) is
 * always listed. */
export function perfAreaOn(areaId: string): boolean {
  const id = areaId.split(".", 1)[0] as PerfId;
  return !PERF_IDS.includes(id) || current[id];
}

export const perfOn = (id: PerfId): boolean => current[id];

/** Tests: back to everything off. */
export function resetPerf(): void {
  current = { ...PERF_OFF };
}
