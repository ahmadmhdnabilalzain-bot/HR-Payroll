import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import type { KrStatus } from "./risk";
import { ownedBy } from "./select";
import { okrView, viewerOf, visibleView } from "./store";

/**
 * OKRs as EVIDENCE for an appraisal (the appraisals module reads this;
 * nothing here edits it). It lists what a person set and how it went,
 * as figures and words. It has no rating, no score and no grade, on
 * purpose: an OKR result is never an automatic rating, and a person
 * (the line manager, then HR) decides what the evidence means. It reads
 * through the visibility rule, so it holds only what the viewer may see.
 */

export interface EvidenceKr {
  id: string;
  title: string;
  /** Whole percent of the way to the target. */
  progressPct: number;
  status: KrStatus;
  /** From a source (Goals and KPIs, the staff list), not typed. */
  live: boolean;
  /** The last check-in's comment, or "". */
  lastComment: string;
}

export interface EvidenceObjective {
  id: string;
  title: string;
  level: "company" | "department" | "personal";
  cycleId: string;
  cycleLabel: string;
  progressPct: number;
  status: KrStatus;
  krs: EvidenceKr[];
}

export interface OkrEvidence {
  personId: string;
  objectives: EvidenceObjective[];
  /** Said on screen wherever the evidence is shown. */
  note: string;
}

export const EVIDENCE_NOTE = "Objectives and key results are evidence for " +
  "the appraisal, not a rating. The manager and HR decide what they mean.";

/** A person's objectives (all cycles, or one), as the viewer may see. */
export function okrEvidence(d: DemoData, s: DemoState, personId: string,
  cycleId?: string): OkrEvidence {
  const v = visibleView(okrView(d, s), viewerOf(d, s));
  const objectives = ownedBy(v, personId).filter((o) => cycleId ===
    undefined || o.cycleId === cycleId).map((o): EvidenceObjective => ({
    id: o.id, title: o.title, level: o.level, cycleId: o.cycleId,
    cycleLabel: v.cycle(o.cycleId)?.label ?? o.cycleId,
    progressPct: Math.floor(o.progress * 100 + 1e-9), status: o.status,
    krs: o.krs.map((k) => ({ id: k.id, title: k.title,
      progressPct: Math.floor(k.progress * 100 + 1e-9), status: k.status,
      live: k.live, lastComment: k.checkIns[0]?.comment ?? "" })) }));
  return { personId, objectives, note: EVIDENCE_NOTE };
}
