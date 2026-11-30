import type { ViewProps } from "../kernel/ui";
import { Outside } from "../shell/Outside";
import { maySeeCycles, mayOpenGrid } from "./access";
import { CyclePage } from "./CyclePage";
import { Cycles } from "./Cycles";
import { Give } from "./Give";
import { NineBoxPage } from "./NineBoxPage";
import { Requests } from "./Requests";
import { use360 } from "./store";
import { SubjectPage } from "./SubjectPage";

/**
 * `#/review360`: 360 feedback. The shell lets any role reach an
 * unlisted path, so each page checks the role itself (access.ts).
 *
 *   #/review360                         the cycles (HR, GM, managers)
 *   #/review360/cycle/<cycle>           one cycle, its people
 *   #/review360/subject/<cycle>/<id>    raters and the result
 *   #/review360/requests                my feedback requests
 *   #/review360/give/<cycle>/<id>       the short questionnaire
 *   #/review360/ninebox/<appraisal>     the nine-box (managers)
 */
export function Review360View(p: ViewProps) {
  const { viewer } = use360();
  const [page, a, b] = p.rest;
  switch (page) {
    case undefined: return maySeeCycles(viewer) ? <Cycles />
      : <Requests />;
    case "cycle": return maySeeCycles(viewer)
      ? <CyclePage key={a} id={a ?? ""} /> : <Outside />;
    case "subject": return <SubjectPage key={`${a}${b}`} cycleId={a ?? ""}
      personId={b ?? ""} />;
    case "requests": return <Requests />;
    case "give": return <Give key={`${a}${b}`} cycleId={a ?? ""}
      subjectId={b ?? ""} />;
    case "ninebox": return mayOpenGrid(viewer)
      ? <NineBoxPage key={a} apprCycleId={a ?? ""} /> : <Outside />;
    default: return <Outside />;
  }
}
