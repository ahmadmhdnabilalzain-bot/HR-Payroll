import type { Role } from "../demo/state";
import type { ChainDef, StepDef } from "./types";

/**
 * The workflow builder's slice: the chains this company built, one per
 * request type, and a log of every build, edit and switch. Kept per
 * company with the rest of the story (demo/persist.ts). Empty at the
 * start, so every request follows its fixed chain until HR builds a
 * route and switches it on.
 */
export interface WfLogEntry {
  seq: number;
  kind: "build" | "edit" | "switch-on" | "switch-off";
  type: string;
  version: number;
  by: string;
  on: string;
}

export interface WorkflowSlice {
  wfChains: Record<string, ChainDef>;
  wfLog: WfLogEntry[];
  /** Counter for seq: made in the reducer (StrictMode safe). */
  nextWf: number;
}

export const WORKFLOW_INITIAL: WorkflowSlice = { wfChains: {}, wfLog: [],
  nextWf: 1 };

export type WorkflowAction =
  | { type: "wf-save"; requestType: string; steps: StepDef[]; by: string;
    on: string }
  | { type: "wf-switch"; requestType: string; on: boolean; by: string;
    day: string; role: Role };

export const WORKFLOW_ACTIONS = ["wf-save", "wf-switch"] as const;

function save<S extends WorkflowSlice>(s: S,
  a: Extract<WorkflowAction, { type: "wf-save" }>): S {
  const was = s.wfChains[a.requestType];
  const version = (was?.version ?? 0) + 1;
  const def: ChainDef = { type: a.requestType, steps: a.steps,
    on: was?.on ?? false, version };
  return { ...s, wfChains: { ...s.wfChains, [a.requestType]: def },
    wfLog: [...s.wfLog, { seq: s.nextWf, kind: was === undefined
      ? "build" : "edit", type: a.requestType, version, by: a.by,
    on: a.on }], nextWf: s.nextWf + 1 };
}

function flip<S extends WorkflowSlice>(s: S,
  a: Extract<WorkflowAction, { type: "wf-switch" }>): S {
  if (a.role !== "hr" && a.role !== "gm") return s;
  const was = s.wfChains[a.requestType];
  if (was === undefined || was.on === a.on) return s;
  if (a.on && was.steps.length === 0) return s;
  return { ...s, wfChains: { ...s.wfChains,
    [a.requestType]: { ...was, on: a.on } },
  wfLog: [...s.wfLog, { seq: s.nextWf, kind: a.on ? "switch-on"
    : "switch-off", type: a.requestType, version: was.version, by: a.by,
  on: a.day }], nextWf: s.nextWf + 1 };
}

export function reduceWorkflow<S extends WorkflowSlice>(s: S,
  a: WorkflowAction): S {
  switch (a.type) {
    case "wf-save": return save(s, a);
    case "wf-switch": return flip(s, a);
  }
}
