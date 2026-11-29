import { navigate } from "../demo/route";
import { useDemo } from "../demo/state";
import { Outside } from "../time/Outside";
import type { ViewProps } from "../views";
import { FleetReport } from "./FleetReport";
import { Fines, Reminders, Vehicles } from "./Lists";
import { Mine } from "./Mine";
import { isOffice, mayUseFleet } from "./see";
import { useEffect } from "react";

/**
 * `#/fleet`: company cars and traffic fines. `#/fleet/vehicles`,
 * `#/fleet/fines`, `#/fleet/reminders`, `#/fleet/report` (HR, the
 * General manager; a manager sees the cars and fines of their team),
 * `#/fleet/mine` (an employee or a manager: their own car and fines).
 * Records are item pages (`#/item/vehicle|fine|fleet-reminder/<id>`).
 * The IT manager has none of it; the front page sends each role to its
 * own page.
 */
export function FleetView(p: ViewProps) {
  const { state } = useDemo();
  const [page] = p.rest;
  const home = state.role === "employee" ? "mine" : "vehicles";
  useEffect(() => {
    if (page === undefined && mayUseFleet(state.role)) {
      navigate("fleet", home);
    }
  }, [page, home, state.role]);
  if (!mayUseFleet(state.role)) return <Outside />;
  switch (page) {
    case undefined: return null;
    case "vehicles": return state.role === "employee" ? <Outside />
      : <Vehicles />;
    case "fines": return state.role === "employee" ? <Outside />
      : <Fines />;
    case "reminders": return isOffice(state.role) ? <Reminders />
      : <Outside />;
    case "report": return isOffice(state.role) ? <FleetReport />
      : <Outside />;
    case "mine": return state.role === "employee" ||
      state.role === "manager" ? <Mine /> : <Outside />;
    default: return <Outside />;
  }
}
