import {
  bonusOf,
  PAYABLE_AFTER_DAYS,
  NEXT_RUN_TEXT,
  recCandidates,
  recCompetencies,
  recEmiratisation,
  recInterviews,
  recNoticeCheck,
  recProbation,
  recScorecards,
  REC_DAY_SLOTS,
  REC_DECLINE_REASONS,
  REC_DEFAULTS,
  REC_EMIRATISATION_NOTE,
  REC_HOLD_REASONS,
  REC_SCALE,
  REC_SHORTLIST_REASONS,
  REC_STAGES,
  REFERRAL_TERMS,
  type DemoCompany,
} from "@payroll/demo-data";
import type { RecruitingData } from "./recruiting-types";

/** Deeper recruiting over the demo company. Imported only by adapter.ts. */
export function adaptRecruiting(c: DemoCompany): RecruitingData {
  let cands: ReturnType<typeof recCandidates> | null = null;
  let ivs: ReturnType<typeof recInterviews> | null = null;
  let cards: ReturnType<typeof recScorecards> | null = null;
  const comps = new Map<string, ReturnType<typeof recCompetencies>>();
  return {
    candidates: () => (cands ??= recCandidates(c)),
    interviews: () => (ivs ??= recInterviews(c)),
    scorecards: () => (cards ??= recScorecards(c)),
    competencies: (k) => {
      if (!comps.has(k)) comps.set(k, recCompetencies(c, k));
      return comps.get(k)!;
    },
    emiratisation: () => recEmiratisation(c),
    emiratisationNote: REC_EMIRATISATION_NOTE(),
    stageRules: REC_STAGES, scale: REC_SCALE,
    declineReasons: REC_DECLINE_REASONS,
    shortlistReasons: REC_SHORTLIST_REASONS, holdReasons: REC_HOLD_REASONS,
    daySlots: REC_DAY_SLOTS, defaults: REC_DEFAULTS,
    probation: recProbation, noticeCheck: recNoticeCheck,
    referral: { bonus: bonusOf, terms: REFERRAL_TERMS,
      nextRun: NEXT_RUN_TEXT, payableAfterDays: PAYABLE_AFTER_DAYS },
  };
}
