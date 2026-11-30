// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { audit, defineModule, slice } from "../kernel/define";
import type { Area } from "../nav/types";
import { benchmarksAudit } from "./audit";
import { BENCHMARKS_INITIAL, type BenchmarksSlice } from "./model";
import {
  BENCHMARKS_ACTIONS,
  reduceBenchmarks,
  type BenchmarksAction,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends BenchmarksSlice {}
  interface ActionMap { benchmarks: BenchmarksAction }
  interface SectionMap { benchmarks: true }
}

const TYPES = Object.fromEntries(BENCHMARKS_ACTIONS.map((t) =>
  [t, true])) as Record<BenchmarksAction["type"], true>;

/**
 * Pay benchmarks (competitor gap 17): the client's own survey bands by
 * CSV paste, compa-ratio and position in band, and the pay-gap check
 * against those bands. HR and the General manager only; the IT manager
 * sees none of it. Nothing is shipped as market data.
 */
const AREAS: readonly Area[] = [
  { id: "benchmarks.bands", section: "pay", group: "controls",
    label: { en: "Pay benchmarks", ar: "مقارنات الرواتب" },
    status: "live", archetype: "custom", roles: ["hr", "gm"], noIt: true,
    route: { section: "benchmarks" },
    keywords: "pay benchmarks survey bands compa ratio compa-ratio " +
      "position in band min mid max grade job family import csv paste " +
      "pay gap market" },
];

export default defineModule({
  id: "benchmarks",
  sections: ["benchmarks"],
  slices: () => [
    slice<BenchmarksAction>({ id: "benchmarks",
      initial: BENCHMARKS_INITIAL, types: TYPES,
      reduce: reduceBenchmarks }),
  ],
  areas: () => [{ group: "benchmarks", areas: AREAS }],
  audit: () => [audit<BenchmarksAction>(TYPES,
    (a, c) => benchmarksAudit(a, c))],
});
