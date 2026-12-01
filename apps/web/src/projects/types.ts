/** A name in both languages (the data's own shape). */
export interface Name { en: string; ar: string }

export type ProjectStatus = "planning" | "active" | "on-hold" | "done";

/**
 * A project has a client (billing's client list) or, when `clientId` is
 * null, an internal owner's team: it is internal work. `billingProjectId`
 * links it to a project of the billing module, whose hour entries are
 * the actual hours; an internal project may have none.
 */
export interface Project {
  id: string;
  name: Name;
  clientId: string | null;
  ownerId: string;
  billingProjectId: string | null;
  status: ProjectStatus;
  /** ISO dates. */
  start: string;
  end: string;
}

/** A stretch of a project between two dates (tasks fall into it by
 * their due date). */
export interface Phase {
  id: string;
  projectId: string;
  name: Name;
  start: string;
  end: string;
}

/** One person on one project: whole hours a week between two dates. */
export interface Assignment {
  id: string;
  projectId: string;
  personId: string;
  hoursPerWeek: number;
  from: string;
  to: string;
}

/** One hour entry of the billing module, as the calculation needs it. */
export interface HourEntry {
  employeeId: string;
  projectId: string;
  date: string;
  minutes: number;
}

/** A task as the calculation needs it (a shared task, with `done`
 * read from the shared list). */
export interface PlanTask {
  id: string;
  dueDate: string;
  done: boolean;
}
