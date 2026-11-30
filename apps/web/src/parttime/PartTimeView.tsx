import type { ViewProps } from "../kernel/ui";
import { Outside } from "../shell/Outside";
import { PersonPage } from "./PersonPage";
import { PartTimePage } from "./PartTimePage";
import { ProbationPage } from "./ProbationPage";

/** `#/parttime`, `#/parttime/probation` and `#/parttime/person/<id>`. */
export function PartTimeView(p: ViewProps) {
  const [a, id, extra] = p.rest;
  if (a === undefined) return <PartTimePage />;
  if (a === "probation" && id === undefined) return <ProbationPage />;
  if (a === "person" && id !== undefined && extra === undefined) {
    return <PersonPage id={id} />;
  }
  return <Outside missing />;
}
