import { useEffect } from "react";
import { navigate } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { Outside } from "../../shell/Outside";
import type { ViewProps } from "../../views";
import { TalentGate } from "../switch/Gate";
import { Proposals } from "./Proposals";
import { PayPropReport } from "./Report";
import { PayTable } from "./Table";

/**
 * `#/talent-payprop/proposals`, `/table`, `/report`: HR and the
 * General manager only (it shows pay; the manager, the IT manager and
 * the employee have none of it in this build). Behind the talent
 * switch: off shows the standard "not on" page.
 */
export function PayPropView(p: ViewProps) {
  const { state } = useDemo();
  const [page] = p.rest;
  const allowed = state.role === "hr" || state.role === "gm";
  useEffect(() => {
    if (page === undefined && allowed && state.talentOn.payprop) {
      navigate("talent-payprop", "proposals");
    }
  }, [page, allowed, state.talentOn.payprop]);
  return (
    <TalentGate id="payprop" title="Pay proposals">
      {!allowed ? <Outside /> : page === "proposals" ? <Proposals />
        : page === "table" ? <PayTable />
          : page === "report" ? <PayPropReport />
            : page === undefined ? null : <Outside />}
    </TalentGate>
  );
}
