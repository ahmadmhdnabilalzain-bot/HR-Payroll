import { SAFETY_BLURBS } from "../people/safety/Report";
import { CHECKS_BLURBS } from "./checks";
import { COST_BLURBS } from "./cost";
import { INSPECTION_BLURBS } from "./inspection";
import { MORE_BLURBS } from "./more";
import { PENSION_BLURBS } from "./pension";
import { PLANNING_BLURBS } from "./planning";
import { ANALYSIS_BLURBS } from "./analysis";
import { BUILDER_BLURBS } from "./builder/blurbs";
import { ASK_BLURBS } from "./ask/blurbs";
import { RECON_BLURBS } from "../nav/areas/recon";
import { SHIFTS_BLURBS } from "../nav/areas/shifts";

/** What each report answers, by area id: the home page's one line. */
export const BLURB: Readonly<Record<string, string>> = {
  ...COST_BLURBS,
  ...PLANNING_BLURBS,
  ...CHECKS_BLURBS,
  ...SAFETY_BLURBS,
  ...MORE_BLURBS,
  ...PENSION_BLURBS,
  ...INSPECTION_BLURBS,
  ...ANALYSIS_BLURBS,
  ...BUILDER_BLURBS,
  ...ASK_BLURBS,
  ...RECON_BLURBS,
  ...SHIFTS_BLURBS,
  "entities.overview": "How do the group's entities compare, in one " +
    "currency?",
  "entities.ledger": "What does each entity's ledger show, in its own " +
    "currency?",
  "assist.reports": "What can I ask the Assistant about my own records?",
  "assist.rules": "Which documented rules does the Assistant follow?",
  "reports.summary": "What is this month's pay, and how does it compare " +
    "with last month?",
  "reports.departments": "Which department costs the most?",
  "reports.files": "Which salary files have been made, and for how much?",
  "reports.trend": "How has pay moved from January to October?",
  "reports.variance": "Why did gross pay change, and who or what caused " +
    "it?",
  "reports.overtime": "What does overtime cost each month, and who " +
    "earned it?",
  "reports.nationality": "How many people of each nationality work here?",
  "reports.documents": "Whose visa, Emirates ID or passport expires " +
    "next?",
  "reports.headcount": "Who joined and who left, and how fast do " +
    "people leave?",
  "reports.leave": "Who has taken or is waiting on leave, and how much " +
    "is left?",
  "reports.dashboard-hr": "What does HR need to look at today?",
  "reports.dashboard-exec": "How is this pay run, in a few numbers?",
  "intel.emiratisation": "What share of staff are Emirati nationals, and " +
    "what would one hire or leaver change?",
  "intel.pay-equity": "Where does pay differ for people of the same " +
    "grade, tenure and rating?",
  "reports.okr": "Which objectives and key results are on track, and " +
    "which are not?",
  "intel.latency": "Where do approvals wait, by department and kind?",
  "intel.routing": "Which approval steps are stalled, and who stands in?",
  "intel.law": "Has a law or rule behind a policy changed?",
  "intel.gov-settings": "Which governance modules are on, and with what " +
    "numbers?",
  "intel.room": "Which documents can an investor or the board open, " +
    "until when, and who has opened them?",
  "intel.esg": "How does the workforce look for the company's own " +
    "sustainability reporting?",
  "it.report": "How long do IT requests take, and is the stock enough?",
  "fleet.report": "What do the company cars and their fines cost, and " +
    "who is driving what?",
  "reports.audit": "Who did what, and has the record been changed " +
    "since?",
};
