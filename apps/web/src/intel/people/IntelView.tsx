import type { ViewProps } from "../../views";
import { AlumniPage } from "./Alumni";
import { ConcernsPage } from "./Concerns";
import { DecisionsPage } from "./Decisions";
import { EsgPage } from "./Esg";
import { ExitPage } from "./Exit";
import { KnowledgePage } from "./Knowledge";
import { NotAvailable } from "./parts";
import { PulsePage } from "./Pulse";
import { ReportPage } from "./Report";
import { RetentionPage } from "./Retention";
import { RoomPage, SharePage } from "./Room";
import { Settings } from "./Settings";
import { AnswerPage, SurveyPage } from "./Survey";

/**
 * `#/intel`: the people and culture modules (spec docs/specs/2026-11-29-
 * intel-people-culture.md). Every page checks its module and its role
 * itself, because the shell lets any role reach an unlisted path.
 *
 *   #/intel/exit[/<person>]     regulated exits
 *   #/intel/knowledge           leaver knowledge wiki
 *   #/intel/survey              exit follow-up survey (HR)
 *   #/intel/concerns[/<case>]   concerns (HR, independent reviewer)
 *   #/intel/decisions           decision post-mortem log
 *   #/intel/retention           retention prompts
 *   #/intel/pulse               weekly pulse
 *   #/intel/room                data room
 *   #/intel/esg                 workforce report
 *   #/intel/alumni              alumni and boomerang alerts
 *   #/intel/culture-settings    module switches
 * Outside the shell (App.tsx asks isOutside in parts.tsx):
 *   #/intel/report              raise or check a concern
 *   #/intel/answer/<token>      the leaver's survey page
 *   #/intel/share/<token>       a data room link
 */
export function IntelView(p: ViewProps) {
  const [page, id] = p.rest;
  switch (page) {
    case "exit": return <ExitPage id={id} />;
    case "knowledge": return <KnowledgePage />;
    case "survey": return <SurveyPage />;
    case "concerns": return <ConcernsPage id={id} />;
    case "decisions": return <DecisionsPage />;
    case "retention": return <RetentionPage />;
    case "pulse": return <PulsePage />;
    case "room": return <RoomPage />;
    case "esg": return <EsgPage />;
    case "alumni": return <AlumniPage />;
    case "culture-settings": return <Settings />;
    case "report": return <ReportPage />;
    case "answer": return <AnswerPage token={id ?? ""} />;
    case "share": return <SharePage token={id ?? ""} />;
    default: return <NotAvailable />;
  }
}
