import { buildDemoSource } from "../../src/demo/data/adapter";
import { buildTimeSource } from "../../src/demo/data/time";
import { ctxOf, type DeskCtx } from "../../src/desk/ctx";
import type { DeskDraft } from "../../src/desk/log";
import { INITIAL, reduce, type DemoState, type Role }
  from "../../src/demo/state";

/** One demo company and its Time data, built once per test file. */
export const src = buildDemoSource();
export const d = src.at({});
export const t = buildTimeSource().data;

export const start = (role: Role = "hr"): DemoState => ({ ...INITIAL, role });

export const ctx = (s: DemoState): DeskCtx => ctxOf(d, s, t);

/** Log a step as a person on the demo's today. */
export const log = (s: DemoState, e: Pick<DeskDraft, "idea" | "kind" |
  "ref"> & Partial<Pick<DeskDraft, "note" | "data">>, by = "emp-028")
  : DemoState => reduce(s, { type: "desk-log", role: s.role,
  entry: { note: "", data: {}, ...e, by, on: d.people.asOf } });
