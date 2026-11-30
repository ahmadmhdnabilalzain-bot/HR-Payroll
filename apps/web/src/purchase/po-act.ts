import { reducePo, type PoAction } from "./reduce-po";
import type { Pur } from "./usePur";

/**
 * Takes an order or settings step only if the reducer would take it:
 * the same pure rules run once on the state the screen sees, so a
 * refusal is told in a sentence instead of a click that does nothing.
 * True when the step was dispatched.
 */
export function tryPo(pur: Pur, a: PoAction): boolean {
  let next: unknown;
  try {
    next = reducePo(pur.state, a);
  } catch {
    return false;
  }
  if (next === pur.state) return false;
  pur.act(a);
  return true;
}
