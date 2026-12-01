import type { Stage } from "./model";

/** The class of each stage's pill: a border style, never colour alone. */
export const STAGE_TONE: Record<Stage, string> = {
  draft: "draft",
  "awaiting-employee": "waiting",
  "awaiting-manager": "waiting",
  signed: "signed",
  "in-progress": "progress",
};
