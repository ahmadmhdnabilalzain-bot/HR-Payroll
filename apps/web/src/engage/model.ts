import type { DemoData } from "../demo/data/types";
import { minGroupOf } from "../intel/people/data";
import { membersOf } from "./people";
import { seedOf } from "./seed";
import type { EngageSlice } from "./state";
import type { Kudo, Response, SurveyDef, SurveyPhase } from "./types";

/**
 * The picture of Engagement: the seed and what people did, merged.
 * Where the demo's today is read, it is the people file's own "as of"
 * date (the demo clock), never the machine's clock.
 */

export const asOfOf = (d: DemoData): string => d.people.asOf;

export function phaseOf(def: SurveyDef, today: string): SurveyPhase {
  if (def.status === "draft") return "draft";
  if (today < def.opensOn) return "scheduled";
  return def.closedNow || today > def.closesOn ? "closed" : "open";
}

export interface SurveyRow {
  def: SurveyDef;
  phase: SurveyPhase;
  /** The group size floor in force: never under the shared minimum. */
  min: number;
  /** People asked, and who has answered (ids; never shown if anonymous). */
  invited: number;
  answered: string[];
  responses: Response[];
}

export interface EngageView {
  today: string;
  surveys: SurveyRow[];
  survey(id: string): SurveyRow | undefined;
  kudos: Kudo[];
}

/** Seeded and made-in-demo surveys, newest window first. */
export function engageView(d: DemoData, s: EngageSlice): EngageView {
  const seed = seedOf(d);
  const today = asOfOf(d);
  const defs = { ...Object.fromEntries(seed.surveys.map((x) =>
    [x.id, x])), ...s.engage.defs };
  const surveys = Object.values(defs).map((def): SurveyRow => ({
    def, phase: phaseOf(def, today), min: minGroupOf(def.minGroup),
    invited: membersOf(d, def.audience).length,
    answered: [...(seed.answered[def.id] ?? []),
      ...(s.engage.answered[def.id] ?? [])],
    responses: [...(seed.responses[def.id] ?? []),
      ...(s.engage.responses[def.id] ?? [])] }))
    .sort((a, b) => b.def.opensOn.localeCompare(a.def.opensOn) ||
      a.def.id.localeCompare(b.def.id));
  const kudos = [...seed.kudos, ...s.engage.kudos]
    .sort((a, b) => b.on.localeCompare(a.on) || b.id.localeCompare(a.id));
  return { today, surveys, kudos,
    survey: (id) => surveys.find((x) => x.def.id === id) };
}

/** Surveys open to a person that they have not yet answered. */
export function waitingFor(d: DemoData, v: EngageView, me: string)
  : SurveyRow[] {
  return v.surveys.filter((r) => r.phase === "open" &&
    membersOf(d, r.def.audience).some((p) => p.id === me) &&
    !r.answered.includes(me));
}
