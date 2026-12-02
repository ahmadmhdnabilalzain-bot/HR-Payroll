import { useGranted } from "../../nav/useGranted";
import { useDemo } from "../../demo/state";
import type { ViewProps } from "../../views";
import { NotFound, Outside } from "./Outside";
import { canWork } from "./model";
import { Calendar } from "./Calendar";
import { Compliance } from "./Compliance";
import { Emiratisation } from "./Emiratisation";
import { LetterRecord, Letters } from "./Letters";
import { Pension } from "./Pension";
import { RequestRecord, Requests } from "./Requests";
import { VisaRecord, Visas } from "./Visas";
import { WarningRecord, Warnings } from "./Warnings";
import { hrefOf } from "../../demo/route";
import { BB6_SCREENS, Bb6Screens } from "../expiry/Screens";
import { bandOfRoute } from "../expiry/model";

/**
 * People papers: `#/people/papers/<screen>[/<id>]`. HR and the
 * General manager only (the guard is here, because People's own
 * visibility check does not cover these paths).
 */
export function Papers(p: ViewProps) {
  const { state } = useDemo();
  const [, screen, id] = p.rest;
  const granted = useGranted();
  // bb6: these check the role themselves (the employee sees own papers).
  if (screen !== undefined && BB6_SCREENS.has(screen)) {
    // `expiring/band/<band>`: the list opened on one band (Home's link).
    if (screen === "expiring" && id === "band") {
      return <Bb6Screens screen={screen} id={undefined}
        band={bandOfRoute(p.rest[3])} />;
    }
    return <Bb6Screens screen={screen} id={id} />;
  }
  if (!canWork(state) && !granted) return <Outside />;
  switch (screen) {
    case "requests":
      return id === undefined ? <Requests /> : <RequestRecord id={id} />;
    case "letters":
      return id === undefined ? <Letters /> : <LetterRecord id={id} />;
    case "visas":
      return id === undefined ? <Visas /> : <VisaRecord id={id} />;
    case "warnings":
      return id === undefined ? <Warnings /> : <WarningRecord id={id} />;
    case "calendar": return <Calendar />;
    case "compliance": return <Compliance />;
    case "emiratisation": return <Emiratisation />;
    case "pension": return <Pension />;
    default:
      return <NotFound what="page" back="People"
        href={hrefOf("people")} />;
  }
}
