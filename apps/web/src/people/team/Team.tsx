import type { ViewProps } from "../../views";
import { CostCentres } from "./CostCentres";
import { CompanyGrades } from "./Grades";
import { Outside, useAllowed } from "./common";
import { OrgChart } from "./OrgChart";
import { Overview } from "./Overview";
import { Positions } from "./Positions";
import { Sites } from "./Sites";

/**
 * `#/people/team/<screen>`: overview, org, positions, sites and
 * cost-centres. People's router hands over the path after "team".
 * HR and the General manager only (others see "outside your view"),
 * except the org chart and the company grades, which everyone sees.
 */
export function Team(p: ViewProps) {
  const allowed = useAllowed();
  // The org chart and the company grades are for everyone (no pay).
  if (p.rest[0] === "org") {
    return <OrgChart key={p.rest[1] ?? ""} focus={p.rest[1]} />;
  }
  if (p.rest[0] === "grades") return <CompanyGrades />;
  if (!allowed) return <Outside />;
  switch (p.rest[0]) {
    case "positions": return <Positions />;
    case "sites": return <Sites />;
    case "cost-centres": return <CostCentres />;
    default: return <Overview />;
  }
}
