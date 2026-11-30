import type { Answers, Hidden, Kudo, Response, SurveyDef } from "./types";

/**
 * The Engagement slice: what people did in the demo, on top of the
 * seeded surveys and posts (seed.ts). Nothing here is an approval, so
 * HR's "Waiting for a decision" never moves.
 *
 * Anonymity is kept in the shape of the data: `answered` holds only
 * who has answered (so one person answers once, sorted so its order
 * says nothing); `responses` holds the answers with the team and, for
 * a named survey only, the person. Responses are kept in a fixed order
 * of their content, not of time, so neither list can be matched to the
 * other.
 */
export interface EngageSlice {
  engage: {
    /** Surveys made or changed in the demo, by id (over the seed). */
    defs: Record<string, SurveyDef>;
    answered: Record<string, string[]>;
    responses: Record<string, Response[]>;
    kudos: Kudo[];
    hidden: Record<string, Hidden>;
    /** Counter for new ids, made in the reducer (StrictMode). */
    next: number;
  };
}

export type SurveyOp = "save" | "publish" | "close";

export type EngageAction =
  | { type: "engage-survey"; op: SurveyOp; def: SurveyDef }
  | { type: "engage-answer"; surveyId: string; by: string; group: string;
    answers: Answers; anonymous: boolean }
  | { type: "engage-kudo"; kudo: Omit<Kudo, "id"> }
  | { type: "engage-hide"; id: string; hidden: Hidden }
  | { type: "engage-unhide"; id: string };

export const ENGAGE_INITIAL: EngageSlice = { engage: { defs: {},
  answered: {}, responses: {}, kudos: [], hidden: {}, next: 1 } };

/** The id a new survey or post gets next (for a link after the save). */
export const newSurveyId = (s: EngageSlice): string =>
  `sv-new-${String(s.engage.next)}`;

const byContent = (a: Response, b: Response): number =>
  JSON.stringify([a.group, a.answers]).localeCompare(
    JSON.stringify([b.group, b.answers]));

export function reduceEngage<S extends EngageSlice>(s: S,
  a: EngageAction): S {
  const e = s.engage;
  switch (a.type) {
    case "engage-survey": {
      const fresh = a.def.id === newSurveyId(s) && e.defs[a.def.id] ===
        undefined;
      return { ...s, engage: { ...e, next: e.next + (fresh ? 1 : 0),
        defs: { ...e.defs, [a.def.id]: a.def } } };
    }
    case "engage-answer": {
      const was = e.answered[a.surveyId] ?? [];
      if (was.includes(a.by)) return s;
      const r: Response = a.anonymous ? { group: a.group,
        answers: a.answers } : { group: a.group, answers: a.answers,
        by: a.by };
      return { ...s, engage: { ...e,
        answered: { ...e.answered,
          [a.surveyId]: [...was, a.by].sort() },
        responses: { ...e.responses, [a.surveyId]:
          [...(e.responses[a.surveyId] ?? []), r].sort(byContent) } } };
    }
    case "engage-kudo":
      return { ...s, engage: { ...e, next: e.next + 1,
        kudos: [...e.kudos, { ...a.kudo, id: `kd-new-${String(e.next)}` }] } };
    case "engage-hide":
      return { ...s, engage: { ...e,
        hidden: { ...e.hidden, [a.id]: a.hidden } } };
    case "engage-unhide": {
      const { [a.id]: _gone, ...rest } = e.hidden;
      return { ...s, engage: { ...e, hidden: rest } };
    }
  }
}
