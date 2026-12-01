import { audit, defineModule, slice } from "../../kernel/define";
import { AREAS } from "./areas";
import { valuesAudit } from "./audit";
import {
  reduceValues,
  VALUES_INITIAL,
  type ValuesAction,
  type ValuesSlice,
} from "./state";

declare module "../../demo/state" {
  interface DemoState extends ValuesSlice {}
  interface ActionMap { values: ValuesAction }
  interface SectionMap { "perf-values": true }
}

const TYPES = { "val-save": true, "val-remove": true } as const;

/**
 * The company's core values with their behaviours (build list row
 * "Core values"). The area ids start with `values.`, so the performance
 * switch hides them while the feature is off (perf/switches/mirror.ts).
 */
export default defineModule({
  id: "perf-values",
  title: "Core values",
  sections: ["perf-values"],
  slices: () => [
    slice<ValuesAction>({ id: "perfvalues", initial: VALUES_INITIAL,
      types: TYPES, reduce: reduceValues }),
  ],
  areas: () => [{ group: "perf-values", areas: AREAS }],
  audit: () => [audit<ValuesAction>(TYPES, (a, c) => valuesAudit(a, c))],
});
