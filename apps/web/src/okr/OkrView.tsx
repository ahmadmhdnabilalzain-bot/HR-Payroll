import { useDemo } from "../demo/state";
import type { ViewProps } from "../views";
import { canReview } from "./access";
import { CheckIns } from "./CheckIns";
import { Dashboard } from "./Dashboard";
import { Department, Departments } from "./Departments";
import { KrPage } from "./KrPage";
import { NewObjective } from "./NewObjective";
import { NotAvailable } from "./NotAvailable";
import { ObjectivePage } from "./ObjectivePage";
import { Overview } from "./Overview";
import { Person } from "./Person";
import { Report } from "./Report";
import { Review } from "./Review";
import { useOkr } from "./store";
import { Tree } from "./Tree";

/**
 * `#/okr`: objectives and key results. The shell lets any role reach
 * an unlisted `#/okr/...` path, so every page here checks the role
 * itself, and what an objective page shows is cut by the visibility
 * rule (access.ts) before it is drawn.
 *
 *   #/okr, #/okr/cycle/<id>   objectives of a cycle
 *   #/okr/objective/<id>, #/okr/kr/<id>
 *   #/okr/tree[/<cycle>]      alignment tree
 *   #/okr/dashboard           General manager, chairman, HR
 *   #/okr/departments, #/okr/department/<id>
 *   #/okr/me, #/okr/person/<id>
 *   #/okr/checkins, #/okr/new[/<cycle>]
 *   #/okr/review/<cycle>      quarterly review (managers, HR, GM)
 *   #/okr/report[/<cycle>]    table with PDF, CSV and Excel
 */
export function OkrView(p: ViewProps) {
  const { state } = useDemo();
  const { viewer } = useOkr();
  const [page, id] = p.rest;
  const office = state.role === "hr" || state.role === "gm";
  switch (page) {
    case undefined:
    case "company": return <Overview />;
    case "cycle": return <Overview key={id} cycleId={id} />;
    case "objective": return <ObjectivePage key={id} id={id ?? ""} />;
    case "kr": return <KrPage key={id} id={id ?? ""} />;
    case "tree": return <Tree key={id} cycleId={id} />;
    case "dashboard": return office ? <Dashboard /> : <NotAvailable />;
    case "departments": return state.role === "it" ? <NotAvailable />
      : <Departments />;
    case "department": return <Department key={id} id={id ?? ""} />;
    case "me": return <Person id="me" />;
    case "person": return <Person key={id} id={id ?? ""} />;
    case "checkins": return <CheckIns />;
    case "new": return <NewObjective key={id} cycleId={id} />;
    case "review": return canReview(viewer) ? <Review key={id}
      cycleId={id ?? ""} /> : <NotAvailable />;
    case "report": return <Report key={id} cycleId={id} />;
    default: return <NotAvailable />;
  }
}
