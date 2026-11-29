import type { ViewProps } from "../views";
import { GovernanceView } from "./governance/GovernanceView";
import { IntelView } from "./workforce/IntelView";

/** Pages that belong to the governance modules. */
const GOVERNANCE_PAGES = new Set(["fraud", "step-up", "passport", "binder",
  "latency", "routing", "law", "governance-settings"]);

/**
 * `#/intel/...`: one section, two module families. Governance pages
 * (payroll checks, step-up, site passport, case binder, approval speed,
 * routing, law watch) go to the governance view; workforce pages
 * (what-if, Emiratisation, org merge, pay equity, settings) go to the
 * workforce view. `#/intel` alone opens the governance hub.
 */
export function IntelRouter(p: ViewProps) {
  const [page] = p.rest;
  if (page === undefined || GOVERNANCE_PAGES.has(page)) {
    return <GovernanceView {...p} />;
  }
  return <IntelView {...p} />;
}
