// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker. Western digits throughout.
import type { enJobs } from "./en-jobs";
import type { Msg } from "./types";

/** Arabic strings for the jobs work; keys match en-jobs.ts. */
export const arJobs: Record<keyof typeof enJobs, Msg> = {
  "leave.availableWord": "متاح",
  "leave.overBalance": "هذا أكثر من رصيدك. المتاح لديك {days}.",
};
