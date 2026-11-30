import type { ViewProps } from "../kernel/ui";
import { Answer } from "./Answer";
import { Builder } from "./Builder";
import { Give } from "./Give";
import { MySurveys } from "./MySurveys";
import { NotAvailable } from "./parts";
import { SurveyPage } from "./SurveyPage";
import { Surveys } from "./Surveys";
import { Wall } from "./Wall";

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
 */
export function EngageView(p: ViewProps) {
  const [page, id] = p.rest;
  switch (page) {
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
