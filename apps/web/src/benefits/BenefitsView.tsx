import { B3Gate } from "../b3/Gate";
import type { ViewProps } from "../views";
import { CataloguePage } from "./Catalogue";
import { ReportPage } from "./Report";

/** `#/benefits/<page>`: the catalogue (default) or the report. Off
 * while the benefits switch is off: B3Gate shows "not on" instead. */
export function BenefitsView({ rest }: ViewProps) {
  return (
    <B3Gate feature="benefits">
      {rest[0] === "report" ? <ReportPage /> : <CataloguePage />}
    </B3Gate>
  );
}
