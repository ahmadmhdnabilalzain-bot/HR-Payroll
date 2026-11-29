import type {
  RecCandidate,
  RecCompetency,
  RecEmiratisation,
  RecInterview,
  RecOwnerRole,
  RecProbation,
  RecScorecard,
  RecSource,
} from "@payroll/demo-data";
import type { Fils } from "@payroll/engine";

/**
 * Deeper recruiting as the screens read it: the package's seed, as
 * types, and the engine-backed answers (probation, notice). Built in
 * recruiting.ts, which only adapter.ts imports.
 */
export type {
  RecCandidate,
  RecCompetency,
  RecEmiratisation,
  RecInterview,
  RecOwnerRole,
  RecProbation,
  RecScorecard,
  RecSource,
};

export interface RecStageRule { stage: string; label: string;
  owner: RecOwnerRole; ownerText: string; days: number }

export interface RecruitingData {
  candidates(): RecCandidate[];
  interviews(): RecInterview[];
  scorecards(): RecScorecard[];
  competencies(jobKey: string): RecCompetency[];
  emiratisation(): RecEmiratisation;
  emiratisationNote: string;
  stageRules: readonly RecStageRule[];
  scale: readonly { n: number; text: string }[];
  declineReasons: readonly string[];
  shortlistReasons: readonly string[];
  holdReasons: readonly string[];
  daySlots: readonly string[];
  defaults: { emiratisationTargetBps: number; keepMonths: number;
    poolMonths: number; probationMonths: number; noticeDays: number;
    offerValidDays: number; interviewMinutes: number;
    gmAboveGross: Fils; feedbackDueDays: number };
  /** The engine's probation end and notice deadline. */
  probation(joiningIso: string, months: number): RecProbation;
  /** null when the notice period is allowed, else the engine's words. */
  noticeCheck(days: number, onIso: string): string | null;
  referral: { bonus(grade: number): Fils; terms: string;
    nextRun: string; payableAfterDays: number };
}
