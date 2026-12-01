import type { DirWhy } from "./rules";

/** The catalogue key that says why a step was refused. */
export const WHY_KEY: Record<DirWhy, string> = {
  DIR_OFF: "directorySync.why.off",
  DIR_ROLE: "directorySync.why.role",
  DIR_RUN_OPEN: "directorySync.why.runOpen",
  DIR_NOT_PREPARED: "directorySync.why.notPrepared",
  DIR_DRY_RUN: "directorySync.why.dryRun",
  DIR_NOT_SIGNED: "directorySync.why.notSigned",
  DIR_NO_RUN: "directorySync.why.noRun",
  DIR_NOTHING: "directorySync.why.nothing",
  DIR_WRITES_MISMATCH: "directorySync.why.mismatch",
};
