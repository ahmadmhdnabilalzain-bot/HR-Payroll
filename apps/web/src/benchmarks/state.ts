import { merged } from "./csv";
import { LIMITS, bandKey, type Band, type BenchmarksSlice, type ImportMode }
  from "./model";

/**
 * The reducer for the client's survey bands. An import is HR's or the
 * General manager's (never the chairman's board). A refusal returns
 * the state as it was, so no audit line is written for it. Nothing
 * here touches pay, the pay run or an approval.
 */
export type BenchmarksAction =
  | { type: "bm-import"; mode: ImportMode; bands: readonly Band[];
    sample: boolean; by: string; on: string }
  | { type: "bm-clear"; by: string; on: string };

export const BENCHMARKS_ACTIONS = ["bm-import", "bm-clear"] as const;

type Host = BenchmarksSlice & { role: string; readOnly: boolean };

const sound = (b: Band): boolean => b.min > 0n && b.min <= b.mid &&
  b.mid <= b.max && b.min < b.max && b.family !== "" && b.source !== "";

export function reduceBenchmarks<S extends Host>(s: S,
  a: BenchmarksAction): S {
  const h = s.benchmarks;
  if (s.readOnly || (s.role !== "hr" && s.role !== "gm")) return s;
  switch (a.type) {
    case "bm-import": {
      const keys = new Set(a.bands.map(bandKey));
      if (a.bands.length === 0 || a.bands.length > LIMITS.rows ||
        keys.size !== a.bands.length || !a.bands.every(sound)) return s;
      const replace = a.mode === "replace";
      const bands = merged(h.bands, a.bands, a.mode);
      const kind = replace && h.bands.length > 0 ? "replace" : "import";
      return { ...s, benchmarks: { bands, seq: h.seq + 1,
        sample: (replace || h.bands.length === 0) ? a.sample
          : h.sample && a.sample,
        log: [...h.log, { seq: h.seq, kind, by: a.by, on: a.on,
          rows: a.bands.length, sample: a.sample }] } };
    }
    case "bm-clear":
      if (h.bands.length === 0) return s;
      return { ...s, benchmarks: { bands: [], sample: false, seq: h.seq + 1,
        log: [...h.log, { seq: h.seq, kind: "clear", by: a.by, on: a.on,
          rows: h.bands.length, sample: h.sample }] } };
  }
}
