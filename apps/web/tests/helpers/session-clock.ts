import type { Clock } from "../../src/session/machine";

/** The real clock as main.tsx makes it; with fake timers it is the
 * fake one (Date.now and setTimeout are both faked). */
export const CLOCK: Clock = {
  now: () => Date.now(),
  after: (fn, ms) => {
    const h = setTimeout(fn, ms);
    return () => clearTimeout(h);
  },
};
