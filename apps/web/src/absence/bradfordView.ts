import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { requestRows } from "../demo/time-off";
import { bandOf, bradford, cleanBands, type BradfordItem,
  type BradfordResult } from "./bradford";
import { kindOfType } from "./rules";

/** The Bradford setting in force: off unless HR switched it on. */
export function bradfordSettings(s: Pick<DemoState, "absenceSettings">):
  { on: boolean; bands: number[] } {
  const x = s.absenceSettings;
  return { on: x.bradfordOn === true, bands: cleanBands(x.bradfordBands) };
}

/** The absence that can count for a person: booked sick leave and the
 * records HR made (a record taken back never counts). */
export function itemsFor(d: DemoData, s: DemoState, id: string):
  BradfordItem[] {
  const booked = requestRows(d, s).filter((r) => r.employeeId === id &&
    r.state === "booked" && kindOfType(r.leaveTypeId) === "sick")
    .map((r): BradfordItem => ({ start: r.startDate, end: r.endDate,
      kind: "sick" }));
  const made = s.absences.filter((r) => r.employeeId === id && !r.voided)
    .map((r): BradfordItem => ({ start: r.startDate, end: r.endDate,
      kind: r.kind }));
  return [...booked, ...made];
}

export const bradfordFor = (d: DemoData, s: DemoState, id: string):
  BradfordResult => bradford(itemsFor(d, s, id), d.people.asOf);

export interface Flagged {
  employeeId: string;
  name: string;
  result: BradfordResult;
  /** 1 for the lowest band and up. */
  band: number;
}

/** Everyone on the staff list over the first band, highest score first.
 * A flag only: nothing reads this for pay. */
export function overBand(d: DemoData, s: DemoState): Flagged[] {
  const { bands } = bradfordSettings(s);
  return d.people.people().filter((p) => p.leftOn === null)
    .map((p) => {
      const result = bradfordFor(d, s, p.id);
      return { employeeId: p.id, name: p.name.en, result,
        band: bandOf(result.score, bands) };
    }).filter((f) => f.band > 0)
    .sort((a, b) => b.result.score - a.result.score ||
      a.name.localeCompare(b.name));
}
