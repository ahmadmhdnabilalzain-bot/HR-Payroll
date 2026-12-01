import { FeatureGate } from "../feature-switch/Gate";
import type { ViewProps } from "../views";
import { CataloguePage } from "./Catalogue";
import { ReportPage } from "./Report";

/** `#/benefits/<page>`: the catalogue (default) or the report. Off
 * while the benefits switch is off: FeatureGate shows "not on" instead. */
export function BenefitsView({ rest }: ViewProps) {
  return (
    <FeatureGate feature="benefits">
      {rest[0] === "report" ? <ReportPage /> : <CataloguePage />}
    </FeatureGate>
  );
}
