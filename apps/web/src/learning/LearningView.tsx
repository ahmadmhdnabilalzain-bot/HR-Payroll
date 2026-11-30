import type { ViewProps } from "../views";
import { Assign } from "./Assign";
import { Catalogue } from "./Catalogue";
import { Certificates } from "./Certificates";
import { CoursePage } from "./CoursePage";
import { ExpiringPage } from "./Expiring";
import { Mine } from "./Mine";
import { NotOpen } from "./NotOpen";
import { Overview } from "./Overview";
import { PathPage } from "./PathPage";
import { Paths } from "./Paths";
import { PersonPage } from "./PersonPage";
import { Reports } from "./Reports";
import { Review } from "./Review";
import { useLearning } from "./store";

/**
 * `#/learning`: Learning (an LMS). The shell lets any role reach an
 * unlisted `#/learning/...` path, so every page checks the role itself.
 *
 *   #/learning                   overview (HR, General manager) or team
 *                                (manager); an employee goes to mine
 *   #/learning/mine              My learning: to do, proof, certificates
 *   #/learning/catalogue         the courses; enrol on an optional one
 *   #/learning/course/<id>       one course and who has done it
 *   #/learning/assign[/<course>] assign, or assign/path/<path>
 *   #/learning/paths, path/<id>  learning paths and progress
 *   #/learning/review            completions to confirm or decline
 *   #/learning/expiring          30, 60 and 90 day window, reminders
 *   #/learning/certificates      certificate records
 *   #/learning/person/<id>       one person's learning (scoped)
 *   #/learning/reports           tables with PDF, CSV and Excel
 */
export function LearningView(p: ViewProps) {
  const { viewer } = useLearning();
  const [page, a, b] = p.rest;
  if (viewer.role === "it") return <NotOpen />;
  const lead = viewer.role !== "employee";
  switch (page) {
    case undefined: return lead ? <Overview /> : <Mine />;
    case "mine": return <Mine />;
    case "catalogue": return <Catalogue />;
    case "course": return <CoursePage key={a} id={a ?? ""} />;
    case "assign": return lead ? <Assign key={`${a}${b}`} kind={a}
      id={b} /> : <NotOpen />;
    case "paths": return <Paths />;
    case "path": return <PathPage key={a} id={a ?? ""} />;
    case "review": return <Review />;
    case "expiring": return <ExpiringPage />;
    case "certificates": return <Certificates />;
    case "person": return <PersonPage key={a} id={a ?? ""} />;
    case "reports": return <Reports />;
    default: return <NotOpen missing />;
  }
}
