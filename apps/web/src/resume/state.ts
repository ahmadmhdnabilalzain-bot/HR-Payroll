import type { Role } from "../demo/state";

/**
 * Duty resumption after long leave (competitor gap 15). One slice: the
 * company's threshold for "long leave", versioned, and HR's record that
 * a person is back at work. Nothing here reads a clock: every action
 * carries its own dates and author.
 */
export interface ResumePolicyVersion {
  version: number;
  by: string;
  on: string;
  /** `leave.resumptionAfterDays`: calendar days of leave from which a
   * return to duty is recorded. A company setting, not a legal rule. */
  minDays: number;
}

/** HR's record of a return. `on` is the day the person was back. */
export interface ResumeMark {
  key: string;
  employeeId: string;
  on: string;
  note: string;
  by: string;
  role: Role;
  at: string;
}

export interface ResumeSlice {
  resumes: Record<string, ResumeMark>;
  resumePolicy: ResumePolicyVersion[];
}

export type ResumeAction =
  | { type: "resume-confirm"; key: string; employeeId: string; on: string;
    note: string; by: string; role: Role; at: string }
  | { type: "resume-undo"; key: string; by: string; at: string }
  | { type: "resume-policy"; minDays: number; by: string; on: string };

export const RESUME_INITIAL: ResumeSlice = { resumes: {},
  resumePolicy: [] };

/** The default until the company saves its own (a company setting). */
export const DEFAULT_MIN_DAYS = 14;
export const MIN_DAYS_RANGE = { min: 1, max: 365 } as const;

export const minDaysOf = (s: Pick<ResumeSlice, "resumePolicy">): number =>
  s.resumePolicy.at(-1)?.minDays ?? DEFAULT_MIN_DAYS;

const clampDays = (n: number): number => Number.isFinite(n)
  ? Math.min(MIN_DAYS_RANGE.max, Math.max(MIN_DAYS_RANGE.min,
    Math.floor(n))) : DEFAULT_MIN_DAYS;

export function reduceResume<S extends ResumeSlice>(s: S, a: ResumeAction)
  : S {
  switch (a.type) {
    case "resume-confirm":
      return { ...s, resumes: { ...s.resumes, [a.key]: { key: a.key,
        employeeId: a.employeeId, on: a.on, note: a.note.trim(), by: a.by,
        role: a.role, at: a.at } } };
    case "resume-undo": {
      if (s.resumes[a.key] === undefined) return s;
      const { [a.key]: _gone, ...rest } = s.resumes;
      return { ...s, resumes: rest };
    }
    case "resume-policy":
      return { ...s, resumePolicy: [...s.resumePolicy, { version:
        s.resumePolicy.length + 1, by: a.by, on: a.on,
      minDays: clampDays(a.minDays) }] };
  }
}
