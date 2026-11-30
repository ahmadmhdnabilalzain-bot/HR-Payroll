import type { MessageKey } from "../i18n/t";
import type { CandidateStage } from "../demo/data/moves-types";
import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { intViews, nameOf, type CandView } from "./log";
import { reqByKey } from "./reqs";
import { scoreOf, type ScoreBasis } from "./score";

/** The score of one candidate from all the scorecards filed for them. */
export function candScore(d: DemoData, s: DemoState, c: CandView)
  : ScoreBasis {
  const r = reqByKey(d, s, c.requisitionId);
  const comps = d.recruiting.competencies(r?.jobKey ?? "");
  const ivs = intViews(d, s).filter((i) => i.candidateId === c.id &&
    (i.status === "held" || i.status === "done"));
  const cards = ivs.flatMap((i) => i.cards);
  const missing = ivs.flatMap((i) => i.missing.map((p) => nameOf(d, p)));
  return scoreOf(comps, cards, cards.length + missing.length, missing);
}

/** Whole days in the stage now, against the stage's target. */
export function stageAge(d: DemoData, c: CandView): { days: number;
  target: number; late: boolean; owner: string } {
  const rule = d.recruiting.stageRules.find((r) => r.stage ===
    c.stageNow);
  const days = Math.max(0, Math.round((Date.parse(d.hiring.asOf) -
    Date.parse(c.sinceIso)) / 86400000));
  const target = rule?.days ?? 0;
  return { days, target, late: target > 0 && days > target,
    owner: rule?.ownerText ?? "" };
}

/** Moves a person may make by hand; offer and hired follow an offer. */
export const FORWARD: Partial<Record<CandidateStage, CandidateStage>> = {
  applied: "screening", screening: "interview" };

export const STAGE_LABEL: Record<CandidateStage, string> = {
  applied: "Applied", screening: "Screening", interview: "Interview",
  offer: "Offer", hired: "Hired", rejected: "Not taken forward",
  withdrawn: "Withdrew" };

/** The same labels as catalogue keys, for the screens. */
export const STAGE_KEY: Record<CandidateStage, MessageKey> = {
  applied: "swRecruiting.stageApplied",
  screening: "swRecruiting.stageScreening",
  interview: "swRecruiting.stageInterview",
  offer: "swRecruiting.stageOffer", hired: "swRecruiting.stageHired",
  rejected: "swRecruiting.stageRejected",
  withdrawn: "swRecruiting.stageWithdrawn" };
