import { draftProblems, publishProblems, tell } from "./validate";
import type { Engage } from "./useEngage";
import type { SurveyDef } from "./types";
import { hrefOf } from "../demo/route";

/**
 * The three things HR does to a survey, each checked then dispatched
 * (so each is audited). They return the problems, or none when done.
 */
export function saveDraft(e: Engage, def: SurveyDef): string[] {
  const bad = draftProblems(def);
  if (bad.length > 0) return tell(e.say, bad);
  e.act({ type: "engage-survey", op: "save", def: { ...def,
    status: "draft" } }, "toast.saved");
  return [];
}

export function publish(e: Engage, def: SurveyDef): string[] {
  const bad = publishProblems(def, e.today);
  if (bad.length > 0) return tell(e.say, bad);
  e.act({ type: "engage-survey", op: "publish", def: { ...def,
    status: "published" } }, "toast.published");
  return [];
}

/** Close now: answers stop, the close date becomes today. */
export function closeNow(e: Engage, def: SurveyDef): void {
  e.act({ type: "engage-survey", op: "close", def: { ...def,
    closedNow: true, closesOn: def.closesOn < e.today ? def.closesOn
      : e.today } }, "toast.closed");
}

export const surveyHref = (id: string): string =>
  hrefOf("engage", "survey", id);
