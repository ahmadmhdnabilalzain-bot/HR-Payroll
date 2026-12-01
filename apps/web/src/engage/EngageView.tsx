import type { ViewProps } from "../kernel/ui";
import { Answer } from "./Answer";
import { Builder } from "./Builder";
import { Give } from "./Give";
import { MySurveys } from "./MySurveys";
import { NotAvailable } from "./parts";
import { SurveyPage } from "./SurveyPage";
import { Surveys } from "./Surveys";
import { Wall } from "./Wall";
import { PollsRoute } from "./polls/PollsRoute";
import { PointsRoute } from "./points/PointsRoute";
import { xtraOn } from "./xtra/mirror";

const EXTRA_PAGES = new Set(["polls", "poll", "poll-builder", "points",
  "redeem", "rewards", "points-report"]);
const EXTRA_OF = (page: string): "polls" | "points" =>
  page.startsWith("poll") ? "polls" : "points";

/**
 * `#/engage`: surveys and recognition. Every page checks the role
 * itself (the shell lets any role reach an unlisted path).
 *
 *   #/engage, #/engage/surveys   all surveys (HR, General manager)
 *   #/engage/survey/<id>         one survey: draft, open or results
 *   #/engage/builder[/<id>]      the survey builder (HR)
 *   #/engage/mine                my surveys
 *   #/engage/answer/<id>         answer an open survey, once
 *   #/engage/wall                the recognition wall
 *   #/engage/give                give recognition
 *   #/engage/polls, poll/<id>    polls (switch on; else not available)
 *   #/engage/poll-builder[/<id>] the poll builder (HR)
 *   #/engage/points, redeem,
 *     rewards, points-report     points and rewards (switch on)
 */
export function EngageView(p: ViewProps) {
  const [page, id] = p.rest;
  if (EXTRA_PAGES.has(page ?? "") && !xtraOn(EXTRA_OF(page ?? ""))) {
    return <NotAvailable />;
  }
  switch (page) {
    case "polls": case "poll": case "poll-builder":
      return <PollsRoute rest={p.rest} />;
    case "points": case "redeem": case "rewards": case "points-report":
      return <PointsRoute rest={p.rest} />;
    case undefined:
    case "surveys": return <Surveys />;
    case "survey": return <SurveyPage key={id} id={id ?? ""} />;
    case "builder": return <Builder key={id ?? "new"}
      {...(id === undefined ? {} : { id })} />;
    case "mine": return <MySurveys />;
    case "answer": return <Answer key={id} id={id ?? ""} />;
    case "wall": return <Wall />;
    case "give": return <Give />;
    default: return <NotAvailable />;
  }
}
