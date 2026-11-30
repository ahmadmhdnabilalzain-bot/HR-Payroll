import type { StepDef } from "./types";

/**
 * Editing a route before it is saved, pure: add, remove, move and
 * change a step. The builder keeps the draft on screen and saves it as
 * one action, so a half-made route never reaches a request.
 */

/** A fresh step id, unique within the draft. */
export function nextStepId(steps: readonly StepDef[]): string {
  const n = Math.max(0, ...steps.map((s) =>
    Number(/^s(\d+)$/.exec(s.id)?.[1] ?? 0)));
  return `s${n + 1}`;
}

export function blankStep(steps: readonly StepDef[]): StepDef {
  return { id: nextStepId(steps), who: { kind: "role", id: "" },
    condition: null, together: false, escalate: null, notify: [] };
}

export const addStep = (steps: readonly StepDef[]): StepDef[] =>
  [...steps, blankStep(steps)];

export const removeStep = (steps: readonly StepDef[], i: number)
  : StepDef[] => steps.filter((_, j) => j !== i);

/** Swap a step with its neighbour (-1 up, +1 down); out of range is a
 * no-op. */
export function moveStep(steps: readonly StepDef[], i: number,
  by: -1 | 1): StepDef[] {
  const j = i + by;
  if (i < 0 || j < 0 || i >= steps.length || j >= steps.length) {
    return [...steps];
  }
  const out = [...steps];
  [out[i], out[j]] = [out[j]!, out[i]!];
  return out;
}

export const patchStep = (steps: readonly StepDef[], i: number,
  patch: Partial<StepDef>): StepDef[] =>
  steps.map((s, j) => j === i ? { ...s, ...patch } : s);

/** Same steps, same order, same settings (to show "unsaved"). */
export const sameSteps = (a: readonly StepDef[], b: readonly StepDef[])
  : boolean => JSON.stringify(a) === JSON.stringify(b);
