import type { DemoData } from "../../demo/data/types";
import type { DemoState } from "../../demo/state";
import { quietKudos, quietList, quietPeople } from "./model";
import { sayIn } from "./words";

/**
 * What Home and the profile call: the moments and thanks without the
 * celebrations of anyone held back, and for HR one neutral line (a
 * count, no names, no reason) pointing at People care.
 */
export function quietMoments<M extends { employeeId: string;
  kind: string }>(d: DemoData, s: DemoState, week: readonly M[],
  next: M | null): { week: M[]; next: M | null; note: string[] } {
  const asOf = d.people.asOf;
  const held = quietPeople(s.uxPeople, asOf).length;
  const nx = next === null ? null : quietList(s.uxPeople, asOf, [next])[0]
    ?? null;
  return { week: quietList(s.uxPeople, asOf, week), next: nx,
    note: held > 0 && s.role === "hr" && !s.readOnly
      ? [sayIn("en")("c.tile", { n: held })] : [] };
}

export const quietThanks = <K extends { to: string }>(d: DemoData,
  s: Pick<DemoState, "uxPeople">, kudos: readonly K[]): K[] =>
  quietKudos(s.uxPeople, d.people.asOf, kudos);
