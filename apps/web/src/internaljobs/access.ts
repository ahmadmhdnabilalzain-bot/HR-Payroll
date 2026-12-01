import type { Person, PersonStatus } from "../demo/data/people-types";
import type { Role } from "../demo/state";

/**
 * Who sees and does what on the internal job board. An employee sees
 * the positions and their own interest only; HR and the General manager
 * see the positions and a count of interests (the names stay on the
 * recruiting screens); the hiring manager sees the names of the people
 * who showed interest in their own positions; IT sees nothing.
 */
const CURRENT: readonly PersonStatus[] = ["active", "probation"];

/** Current staff: someone on the books now (not left, not yet joined). */
export const isCurrent = (p: Pick<Person, "status">): boolean =>
  CURRENT.includes(p.status);

export const maySee = (role: Role): boolean => role !== "it";

export const mayApply = (role: Role, readOnly: boolean): boolean =>
  role === "employee" && !readOnly;

export const mayCount = (role: Role): boolean =>
  role === "hr" || role === "gm";

/** The hiring manager's own positions only (never another manager's). */
export const mayNoticeRows = (role: Role, me: string,
  hiringManagerId: string): boolean =>
  role === "manager" && hiringManagerId === me;

export const mayReadSettings = (role: Role): boolean =>
  role === "hr" || role === "gm";

export const mayEditSettings = (role: Role, readOnly: boolean): boolean =>
  role === "hr" && !readOnly;
