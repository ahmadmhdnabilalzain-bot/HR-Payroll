import type { DemoData } from "../../demo/data/types";
import type { DemoState } from "../../demo/state";
import { candViews, type CandView } from "../../recruiting/log";
import { rightsOf, type AssessRights } from "./access";
import { worldOf, type World } from "./derive";
import { scoreOf, summarise, type Card, type CardSummary, type Score,
  type Slot } from "./model";

/** The assessment world of this store: the seed shows only while the
 * feature is switched on. */
export const worldFor = (s: DemoState): World =>
  worldOf(s.assessLog, s.talentOn.assess);

export interface SlotRow {
  slot: Slot;
  cards: Card[];
  summary: CardSummary;
}

export interface AssessmentRow {
  assignId: string;
  setId: string;
  setTitle: string;
  /** Null until HR has entered the candidate's answers. */
  score: Score | null;
  answeredOn: string | null;
}

export interface CandidateBundle {
  candidateId: string;
  slots: SlotRow[];
  assessments: AssessmentRow[];
  passMark: number;
}

export function slotRows(w: World, candId: string): SlotRow[] {
  return w.slots.filter((x) => x.candidateId === candId)
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt)).map((slot) => {
      const cards = w.cards.filter((c) => c.slotId === slot.id);
      return { slot, cards, summary: summarise(cards) };
    });
}

export function assessmentRows(w: World, candId: string): AssessmentRow[] {
  return w.assigns.filter((a) => a.candidateId === candId).flatMap((a) => {
    const set = w.sets.find((x) => x.id === a.setId);
    return set === undefined ? [] : [{ assignId: a.id, setId: set.id,
      setTitle: set.title, answeredOn: a.answeredOn,
      score: a.answers === null ? null
        : scoreOf(set, a.answers, w.passMark) }];
  });
}

export function bundleFor(w: World, candId: string): CandidateBundle {
  return { candidateId: candId, slots: slotRows(w, candId),
    assessments: assessmentRows(w, candId), passMark: w.passMark };
}

/** The candidates the viewer may open here, with their rights. */
export function visible(d: DemoData, s: DemoState)
  : { cand: CandView; rights: AssessRights }[] {
  const w = worldFor(s);
  return candViews(d, s).flatMap((cand) => {
    const rights = rightsOf(d, s, cand, w.slots);
    return rights.open ? [{ cand, rights }] : [];
  });
}
