import type { Localized } from "../demo/data/types";

/**
 * What the Learning module is made of: the course catalogue, the
 * paths, the seeded records and the events people add. Plain data, no
 * React. A course has no cost and no price: nothing here is pay.
 */
export interface Course {
  id: string;
  title: Localized;
  category: Localized;
  /** Time to take it, in minutes. */
  minutes: number;
  mandatory: boolean;
  /** Months a completion stays valid; null when it never lapses. */
  validityMonths: number | null;
  provider: string;
  /** Pass mark out of 100; null when the course is not scored. */
  passMark: number | null;
}

export interface Path {
  id: string;
  title: Localized;
  about: Localized;
  /** In the order they are taken. */
  courseIds: readonly string[];
}

export type EnrolState = "assigned" | "review" | "declined" | "completed";

/** One person on one course, as the seed has it (or as the talent
 * records of the demo company say). */
export interface SeedEnrol {
  personId: string;
  courseId: string;
  assignedOn: string;
  dueOn: string | null;
  state: "assigned" | "review" | "completed";
  completedOn: string | null;
  score: number | null;
  proof: string | null;
  confirmedBy: string | null;
}

export interface Cert {
  id: string;
  personId: string;
  /** The catalogue course it is for, or null for an outside one. */
  courseId: string | null;
  title: string;
  issuedOn: string;
  expiresOn: string | null;
  fileName: string;
  uploadedBy: string;
  uploadedOn: string;
}

export type Scope = "person" | "team" | "company";
