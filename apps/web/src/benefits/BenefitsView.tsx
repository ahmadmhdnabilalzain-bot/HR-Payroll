import { useDemo } from "../demo/state";
import { FeatureGate } from "../feature-switch/Gate";
import { Outside } from "../shell/Outside";
import type { ViewProps } from "../views";
import { seesBenefits } from "./access";
import { CataloguePage } from "./Catalogue";
import { ReportPage } from "./Report";

/** `#/benefits/<page>`: the catalogue (default) or the report. A seat
 * that may not open them gets the refusal page, not the screen: the
 * route guard says it first, and this is the same check by URL (as the
 * Projects view makes it). Off while the benefits switch is off:
 * FeatureGate shows "not on" instead. */
export function BenefitsView({ rest }: ViewProps) {
  const { state } = useDemo();
  if (!seesBenefits(state)) return <Outside />;
  return (
    <FeatureGate feature="benefits">
      {rest[0] === "report" ? <ReportPage /> : <CataloguePage />}
    </FeatureGate>
  );
}
