import type { ViewProps } from "../views";
import { GovernanceView } from "./governance/GovernanceView";
import { IntelView as PeopleView } from "./people/IntelView";
import { IntelView as OpsView } from "./ops/IntelView";
import { IntelView as WorkforceView } from "./workforce/IntelView";

/** Pages of the governance modules. */
const GOVERNANCE = new Set(["fraud", "step-up", "passport", "binder",
  "latency", "routing", "law", "governance-settings"]);

/** Pages of the people and culture modules. */
const PEOPLE = new Set(["exit", "knowledge", "survey", "concerns",
  "decisions", "retention", "pulse", "room", "esg", "alumni",
  "culture-settings", "report", "answer", "share"]);

/** Pages of the workforce operations modules. */
const OPS = new Set(["clash", "bus-factor", "skills", "ramp", "ppe",
  "contractors", "housing", "roll-call", "role-creep", "one-on-one",
  "ops-settings"]);

/**
 * `#/intel/...`: one section, four module families. Governance pages
 * go to the governance view, people and culture pages to the people
 * view, operations pages (bus factor, skills, roll-call...) to the
 * operations view, workforce pages (what-if, Emiratisation, org merge,
 * pay equity,
 * settings) to the workforce view. `#/intel` alone opens the governance
 * hub.
 */
export function IntelRouter(p: ViewProps) {
  const [page] = p.rest;
  if (page === undefined || GOVERNANCE.has(page)) {
    return <GovernanceView {...p} />;
  }
  if (PEOPLE.has(page)) return <PeopleView {...p} />;
  if (OPS.has(page)) return <OpsView {...p} />;
  return <WorkforceView {...p} />;
}
