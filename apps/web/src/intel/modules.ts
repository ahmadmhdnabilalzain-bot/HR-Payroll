import { moduleOn as governanceOn }
  from "./governance/modules";
import { moduleOn as workforceOn } from "./workforce/flags";

/** Governance module ids (intel/governance/modules.ts). */
const GOVERNANCE = new Set(["fraud", "stepup", "passport", "binder",
  "latency", "routing", "lawwatch"]);

/**
 * One tenant switch for every intelligence module: governance ids ask
 * the governance flags, everything else the workforce flags.
 */
export const moduleOn = (id: string): boolean =>
  GOVERNANCE.has(id) ? governanceOn(id) : workforceOn(id);
