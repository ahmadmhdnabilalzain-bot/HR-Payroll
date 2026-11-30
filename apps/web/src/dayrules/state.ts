import {
  DAYRULES_DEFAULT_POLICY,
  dayrulesNormalise,
  type DayrulesPolicy,
} from "@payroll/engine";

/**
 * The client's day and overtime policy (task 20, LEA-014 and LEA-019).
 * One slice in the demo store. Nothing here reads a clock or a random
 * source: every action carries its own date and author. The policy is
 * versioned, newest last; nothing is ever edited in place. The pages are
 * live (owner ruling 24dm); the policy is read only by this module's own
 * screens, so no existing figure moves.
 */
export interface DayrulesVersion extends DayrulesPolicy {
  version: number;
  by: string;
  on: string;
}

export interface DayrulesSlice {
  /** Newest last; the last entry is the policy in force. */
  dayrulesPolicy: DayrulesVersion[];
}

export type DayrulesAction =
  { type: "dyr-policy"; by: string; on: string;
    policy: DayrulesPolicy };

export const DAYRULES_INITIAL: DayrulesSlice = { dayrulesPolicy: [] };

/** The newest version, or null when none was ever saved. */
export const dayrulesVersionOf = (s: Partial<DayrulesSlice>):
  DayrulesVersion | null => s.dayrulesPolicy?.at(-1) ?? null;

/** The form's starting policy: the version in force, else the
 * starting values. */
export const dayrulesDraftOf = (s: Partial<DayrulesSlice>):
  DayrulesPolicy => {
  const v = dayrulesVersionOf(s);
  return v === null ? DAYRULES_DEFAULT_POLICY : dayrulesNormalise(v);
};

/** The policy in force: the newest version, else the starting values
 * (neutral, the client's to replace). */
export const dayrulesPolicyOf = dayrulesDraftOf;

/**
 * The port other modules may call. A module reads it only when it
 * chooses to; this module never edits theirs. With no version saved it
 * is null, so a caller that has not been told a policy changes nothing.
 */
export const dayrulesPolicyIfOn = (s: Partial<DayrulesSlice>):
  DayrulesPolicy | null => dayrulesVersionOf(s) === null ? null
  : dayrulesDraftOf(s);

export function reduceDayrules<S extends DayrulesSlice>(s: S,
  a: DayrulesAction): S {
  switch (a.type) {
    case "dyr-policy":
      return { ...s, dayrulesPolicy: [...s.dayrulesPolicy,
        { ...dayrulesNormalise(a.policy),
          version: s.dayrulesPolicy.length + 1, by: a.by, on: a.on }] };
  }
}
