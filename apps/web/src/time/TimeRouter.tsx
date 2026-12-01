import { useGranted } from "../nav/useGranted";
import { Suspense } from "react";
import { useDemo } from "../demo/state";
import { TimeOff } from "../timeoff/TimeOff";
import type { ViewProps } from "../views";
import { Against } from "./Against";
import { Balances } from "./Balances";
import { Outside } from "./Outside";
import { GRANTS } from "../nav/seats";
import { More } from "./more/More";
import { Crew, CrewRecord, Overtime, OvertimeRecord } from "./Overtime";
import { Punches } from "./Punches";
import { Register, RegisterRecord } from "./Register";
import { Plan, Roster } from "./Roster";
import { SLUG_ROLES } from "./routes";
import { Today } from "./Today";
import { AttendanceToday } from "../ops/AttendanceToday";
import { Schedules } from "../ops/Schedules";
import { Tasks, TeamToday } from "../ops/TeamToday";
import { Shifts } from "../shifts/Shifts";
import { loadTimeSource } from "../demo/data/time-load";
import { W } from "./words";
import { Loading } from "../ui/templates";
import { ClockLog } from "../clock/ClockLog";
import { GeoGate } from "../clock/GeoGate";
import { WorkSites } from "../clock/WorkSites";
import { GeofenceReview } from "../clock/GeofenceReview";

// Start loading the Time data at app start; it is its own chunk.
void loadTimeSource();

function Page(p: { rest: string[] }) {
  const [slug, a, b] = p.rest;
  switch (slug) {
    case "attendance": return <Today />;
    case "register": return a === undefined ? <Register />
      : <RegisterRecord id={a} />;
    case "against": return <Against />;
    case "punches": return <Punches />;
    case "overtime":
      if (a === "crew") return b === undefined ? <Crew />
        : <CrewRecord id={b} />;
      return a === undefined ? <Overtime /> : <OvertimeRecord id={a} />;
    case "roster": return <Roster />;
    case "plan": return <Plan />;
    case "balances": return <Balances />;
    case "today": return <AttendanceToday />;
    case "team-today": return <TeamToday rest={p.rest} />;
    case "schedules": return <Schedules />;
    case "shifts": return <Shifts rest={p.rest} />;
    case "clock-log": return <ClockLog />;
    case "work-sites": return <GeoGate><WorkSites /></GeoGate>;
    case "geofence-review": return <GeoGate><GeofenceReview /></GeoGate>;
    case "tasks": return <Tasks rest={p.rest} />;
    default: return <Outside />;
  }
}

/**
 * `#/time-off`: the Time off view as it was. `#/time-off/<page>`: the
 * Time areas around it (attendance, overtime, rosters, balances).
 */
export function TimeRouter(p: ViewProps) {
  const { state } = useDemo();
  const slug = p.rest[0];
  const granted = useGranted();
  if (slug === undefined) return <TimeOff rest={p.rest} />;
  if (slug === "more") return <More rest={p.rest} />;
  const roles = SLUG_ROLES[slug];
  // A read-only seat (the chairman) reaches only what its grants list,
  // as the registry's roleAllows does: its base role does not count.
  const readOnly = state.seatGrants.some((g) =>
    GRANTS.find((x) => x.id === g)?.readOnly === true);
  const byRole = !readOnly && roles !== undefined &&
    roles.includes(state.role);
  if (roles === undefined || !(byRole || granted)) {
    return <Outside />;
  }
  return (
    <Suspense fallback={<Loading label={W.loading} />}>
      <Page rest={p.rest} />
    </Suspense>
  );
}
