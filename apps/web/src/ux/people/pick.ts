/**
 * The pick-and-place path that makes drag-to-delegate work without a
 * pointer: choose a person (Enter or Space), choose a step (Enter), and
 * the delegation is asked for. Pure so a test can walk it. A pointer
 * drag ends in the very same `drop`.
 */
export interface PickState { picked: string | null }

export type PickEvent =
  | { kind: "pick"; person: string }
  | { kind: "cancel" }
  | { kind: "drop"; step: string };

export type PickOut = { state: PickState;
  ask: { person: string; step: string } | null };

export const PICK_START: PickState = { picked: null };

export function pickStep(s: PickState, e: PickEvent): PickOut {
  switch (e.kind) {
    case "pick": return { state: { picked: s.picked === e.person ? null
      : e.person }, ask: null };
    case "cancel": return { state: PICK_START, ask: null };
    case "drop": return s.picked === null
      ? { state: s, ask: null }
      : { state: PICK_START, ask: { person: s.picked, step: e.step } };
  }
}

/** The step under a point, found by its data attribute (touch too). */
export function stepAt(doc: Pick<Document, "elementFromPoint">, x: number,
  y: number): string | null {
  const el = doc.elementFromPoint(x, y);
  const hit = el?.closest("[data-drop-step]") ?? null;
  return hit === null ? null : hit.getAttribute("data-drop-step");
}
