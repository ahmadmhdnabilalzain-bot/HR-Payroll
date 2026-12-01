import type { Decider } from "./model";

/** The job-description owner of the default stages, as the decider. */
export const DECIDER_OF_OWNER: Record<string, Decider> = {
  "hr": "hr",
  "hiring-manager": "hiring manager",
  "gm": "general manager",
};
