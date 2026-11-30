import type { RoundingMode } from "./handoff";

/** A name in both languages (the data's own shape, kept local so the
 * calculation files import nothing from the screens). */
export interface Name { en: string; ar: string }

export interface BillClient { id: string; name: Name }

export type ProjectStatus = "active" | "on-hold" | "closed";

/**
 * Rates per hour in integer fils. A person's own rate beats the rate of
 * their role (the job key from the people data); a person with neither
 * has no rate, their hours are shown but never priced.
 */
export interface RateCard {
  roles: Readonly<Record<string, number>>;
  people: Readonly<Record<string, number>>;
}

export interface BillProject {
  id: string;
  clientId: string;
  name: Name;
  status: ProjectStatus;
  /** Hours the client agreed, in minutes. */
  budgetMinutes: number;
  rates: RateCard;
  /** How a part of a fil is settled; always written on the project. */
  rounding: RoundingMode;
}

/** One person, one project, one day: whole minutes. */
export interface BillEntry {
  id: string;
  employeeId: string;
  projectId: string;
  /** ISO date. */
  date: string;
  minutes: number;
  billable: boolean;
  /** Set on an entry logged in the demo (it can be taken back). */
  loggedBy?: string;
}

/** Who and when, the demo's date. */
export interface BillStamp { by: string; on: string }

/** What the calculation needs to know about one person. */
export interface PersonInfo { id: string; jobKey: string }
