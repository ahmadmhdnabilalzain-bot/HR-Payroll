import type { DemoCompany } from "./types";

/**
 * The people the fourteen seats stand for in the demo (LEDGER
 * 24v): the five persona seats (HR manager, GM, team manager, employee,
 * IT manager) and the nine seat holders of nav/seats. The fill files
 * give each of them something of their own to show. All are existing
 * roster people (no new staff); a tenant whose roster lacks one of the
 * ids simply gets no fill for that person.
 */
export const SEAT_PEOPLE: readonly string[] = [
  "emp-028", "emp-001", "emp-016", "emp-017", "emp-030",
  "emp-026", "emp-027", "emp-020", "emp-002", "emp-024", "emp-031",
  "emp-029", "emp-003", "emp-004", "emp-025",
];

/** The seat people who are on this company's roster and not leaving. */
export function seatPeople(c: DemoCompany): string[] {
  return SEAT_PEOPLE.filter((id) => c.employees.some((e) =>
    e.id === id && e.leavingDate === null));
}
