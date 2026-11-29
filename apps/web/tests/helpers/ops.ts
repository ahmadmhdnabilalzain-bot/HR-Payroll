import { buildDemoSource } from "../../src/demo/data/adapter";
import { buildTimeSource } from "../../src/demo/data/time";
import type { OpsFields } from "../../src/intel/ops/ui";
import type { OpsSettings } from "../../src/demo/intel-ops-state";
import { INITIAL, reduce, type DemoState, type Role }
  from "../../src/demo/state";
import { ctxOf, type Ctx } from "../../src/intel/ops/source";

/** One demo company and its Time data, built once per test file. */
export const src = buildDemoSource();
export const d = src.at({});
export const t = buildTimeSource().data;

export const start = (role: Role = "hr"): DemoState => ({ ...INITIAL, role });

export const withSet = (s: DemoState, patch: Partial<OpsSettings>)
  : DemoState => reduce(s, { type: "ops-set", patch });

export const ctx = (s: DemoState): Ctx => ctxOf(d, s, t);

/** Log a step as a person on the demo's today. */
export const log = (s: DemoState, e: OpsFields, by = "emp-028"): DemoState =>
  reduce(s, { type: "ops-log", event: { ...e, by, on: d.people.asOf } as
    never });
