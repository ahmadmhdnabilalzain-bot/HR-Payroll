import type { DemoCompany } from "./types";

/**
 * The people the fourteen seats stand for in the demo company (LEDGER 24v):
 * the five persona seats (HR manager, GM, team manager, employee, IT
 * manager) and the nine seat holders of nav/seats. The fill files give
 * each of them something of their own to show. All are existing roster
 * people (no new staff).
 *
 * The insurer and the contractor have their own people under the same
 * ids (workforce.ts), so every fill first asks `isBankRoster`: the fill
 * applies only when each seat id is the person it was written for.
 */
export const SEAT_PEOPLE: readonly string[] = [
  "emp-028", "emp-001", "emp-016", "emp-017", "emp-030",
  "emp-026", "emp-027", "emp-020", "emp-002", "emp-024", "emp-031",
  "emp-029", "emp-003", "emp-004", "emp-025",
];

const SEAT_NAMES: Readonly<Record<string, string>> = {
  "emp-028": "Fatima Al Ketbi", "emp-001": "Khalid Al Nuaimi",
  "emp-016": "Arjun Menon", "emp-017": "Jose Reyes",
  "emp-030": "Vikram Rao", "emp-026": "Karim Saade",
  "emp-027": "Juma Al Zaabi", "emp-020": "Nimal Perera",
  "emp-002": "Sara Haddad", "emp-024": "Hessa Al Mheiri",
  "emp-031": "Emily Carter", "emp-029": "Grace Wanjiru",
  "emp-003": "Mariam Al Suwaidi", "emp-004": "Hamdan Al Dhaheri",
  "emp-025": "Youssef Adel",
};

/** Is this the demo company's own roster (every seat id is its person)? */
export const isBankRoster = (nameOf: (id: string) => string | undefined)
  : boolean => SEAT_PEOPLE.every((id) => nameOf(id) === SEAT_NAMES[id]);

/** The seat people who are on this company's roster and not leaving;
 * none for any other workforce. */
export function seatPeople(c: DemoCompany): string[] {
  const find = (id: string) => c.employees.find((e) => e.id === id);
  if (!isBankRoster((id) => find(id)?.fullName)) return [];
  return SEAT_PEOPLE.filter((id) => find(id)?.leavingDate === null);
}
