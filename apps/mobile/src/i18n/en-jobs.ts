import type { Msg } from "./types";

/** English strings for the jobs work (see docs/mobile/README.md). */
export const enJobs = {
  "leave.availableWord": "available",
  "leave.overBalance":
    "This is more than your balance. You have {days} available.",
} as const satisfies Record<string, Msg>;
