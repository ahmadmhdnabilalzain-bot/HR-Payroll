import { type ActionId, type ChallengeEntry, CLOCK_START,
  DEFAULT_CONFIG, type SecondStepConfig } from "./rules";

/** Who changed the setting, or moved the demo clock. */
export interface SecondStepChange {
  id: number;
  who: string;
  role: string;
  on: string;
  atMin: number;
  what: { en: string; ar: string };
}

export interface SecondStepSlice {
  secondStepConfig: SecondStepConfig;
  /** Append only: nothing is ever edited or removed. */
  secondStepLog: ChallengeEntry[];
  secondStepChanges: SecondStepChange[];
  /** The demo clock, in minutes since midnight. */
  secondStepClock: number;
  nextSecondStep: number;
}

export type SecondStepStamp = Pick<SecondStepChange, "who" | "role" | "on">;

export type SecondStepAction =
  | { type: "second-step-config"; config: SecondStepConfig;
    what: SecondStepChange["what"];
    stamp: SecondStepStamp }
  | { type: "second-step-record"; entry: Omit<ChallengeEntry, "id" |
    "atMin"> }
  | { type: "second-step-tick"; minutes: number; stamp: SecondStepStamp };

export const SECOND_STEP_INITIAL: SecondStepSlice = {
  secondStepConfig: DEFAULT_CONFIG, secondStepLog: [],
  secondStepChanges: [], secondStepClock: CLOCK_START, nextSecondStep: 1 };

export function reduceSecondStep<S extends SecondStepSlice>(s: S,
  a: SecondStepAction): S {
  switch (a.type) {
    case "second-step-config":
      return { ...s, secondStepConfig: a.config,
        nextSecondStep: s.nextSecondStep + 1,
        secondStepChanges: [{ id: s.nextSecondStep, ...a.stamp,
          atMin: s.secondStepClock, what: a.what },
        ...s.secondStepChanges] };
    case "second-step-record":
      return { ...s, nextSecondStep: s.nextSecondStep + 1,
        secondStepLog: [...s.secondStepLog, { ...a.entry,
          id: s.nextSecondStep, atMin: s.secondStepClock }] };
    case "second-step-tick":
      return { ...s, secondStepClock: s.secondStepClock + a.minutes,
        nextSecondStep: s.nextSecondStep + 1,
        secondStepChanges: [{ id: s.nextSecondStep, ...a.stamp,
          atMin: s.secondStepClock + a.minutes,
          what: { en: `Demo clock moved on ${a.minutes} minutes`,
            ar: `تقدّمت ساعة العرض ${a.minutes} دقيقة` } },
        ...s.secondStepChanges] };
  }
}

export type { ActionId };
