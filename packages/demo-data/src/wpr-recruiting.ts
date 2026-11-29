import {
  calculateProbation,
  EMPLOYMENT_PACKS,
  fils,
  validateContractNotice,
  type Fils,
} from "@payroll/engine";
import { AS_OF } from "./calendar";
import { roleProfile } from "./grades";
import type { DemoCompany } from "./types";
import { stagesTemplate } from "./wpe-hiring";
import {
  jobTitleText,
  movesDataOf,
  type CandidateStage,
} from "./wp3";
import { theEmployer } from "./workforce";

/**
 * WPR recruiting seed: what the deeper recruiting module reads beside
 * the WP3 candidates, interviews and offers. FICTIONAL people, contacts
 * and CV file names (names only: no file exists). Nothing here ranks or
 * screens a person: scores are ratings people entered, kept as data.
 * Sensitive attributes are not held beyond the UAE national flag, which
 * is for the bank's Emiratisation reporting and is shown to HR only.
 */

export type RecSource = "Job portal" | "Agency" | "Referral" |
  "Walk-in" | "Former staff" | "Internal";

export interface RecCandidate {
  id: string;
  name: string;
  /** ISO 3166 two-letter code, as on the staff list. */
  nationality: string;
  /** For the Emiratisation count only; HR sees it, nobody else. */
  uaeNational: boolean;
  requisitionId: string;
  stage: CandidateStage;
  appliedIso: string;
  /** When the person entered the current stage. */
  stageSinceIso: string;
  source: RecSource;
  referrerId: string | null;
  email: string;
  phone: string;
  /** A file name only: the demo stores no files. */
  cvFile: string;
  documents: string[];
  /** Monthly basic they asked for. HR and the GM only. */
  expectation: Fils;
  note: string;
  offerId: string | null;
  employeeId: string | null;
  /** Why the bank holds the data, and until when (a bank policy). */
  consentNote: string;
  keepUntilIso: string;
  /** Agreed to be kept in the talent pool. */
  pool: boolean;
}

export interface RecInterview {
  id: string;
  candidateId: string;
  stageName: string;
  iso: string;
  time: string;
  panelIds: string[];
  status: "booked" | "awaiting" | "done";
  outcome: "pass" | "fail" | null;
}

export interface RecCompetency {
  id: string;
  label: string;
  /** Percent; the weights of one role add up to 100. */
  weight: number;
  fromProfile: boolean;
}

export interface RecScorecard {
  id: string;
  interviewId: string;
  interviewerId: string;
  ratings: Record<string, number>;
  recommendation: "yes" | "maybe" | "no";
  comment: string;
  onIso: string;
}

export const REC_SCALE: readonly { n: number; text: string }[] = [
  { n: 1, text: "No evidence shown" },
  { n: 2, text: "Some evidence, below the level the role needs" },
  { n: 3, text: "Meets the level the role needs" },
  { n: 4, text: "Above the level the role needs" },
  { n: 5, text: "Clearly outstanding, with examples" }];

/** Stage rules: who owns a stage and how many days it should take. */
export type RecOwnerRole = "hr" | "hiring-manager" | "gm";
export const REC_STAGES: readonly { stage: CandidateStage; label: string;
  owner: RecOwnerRole; ownerText: string; days: number }[] = [
  { stage: "applied", label: "Applied", owner: "hr",
    ownerText: "Recruiter (HR)", days: 3 },
  { stage: "screening", label: "Screening", owner: "hr",
    ownerText: "Recruiter (HR)", days: 7 },
  { stage: "interview", label: "Interview", owner: "hiring-manager",
    ownerText: "Hiring manager", days: 14 },
  { stage: "offer", label: "Offer", owner: "hr",
    ownerText: "HR manager", days: 7 },
  { stage: "hired", label: "Hired", owner: "hr",
    ownerText: "HR manager", days: 0 }];

/** Fixed reasons: none names a protected trait (DL 33/2021 Art 4). */
export const REC_DECLINE_REASONS: readonly string[] = [
  "Not enough experience for this role",
  "Skills do not match the role requirements",
  "Another candidate matched the requirements more closely",
  "Pay expectation is outside the grade band",
  "The candidate withdrew",
  "The position is on hold or closed"];
export const REC_SHORTLIST_REASONS: readonly string[] = [
  "Meets every must-have in the role profile",
  "Strong scorecards from the panel",
  "Matches the requirements and is available soon"];
export const REC_HOLD_REASONS: readonly string[] = [
  "Waiting for the other interviews",
  "The position is on hold",
  "Waiting for the panel's feedback"];

/** The bank's own settings; defaults are parameters, not findings. */
export const REC_DEFAULTS = {
  /** Basis points of the headcount: the bank's own target, to confirm. */
  emiratisationTargetBps: 4500,
  keepMonths: 12,
  poolMonths: 24,
  probationMonths: 6,
  noticeDays: 30,
  offerValidDays: 7,
  interviewMinutes: 45,
  /** The GM signs offers whose monthly gross is above this. */
  gmAboveGross: fils(3000000n),
  feedbackDueDays: 3,
} as const;

export const REC_DAY_SLOTS: readonly string[] = ["09:30", "10:30",
  "11:30", "14:00", "15:00", "16:00"];

const pad = (n: number): string => String(n).padStart(2, "0");

function addMonthsIso(iso: string, months: number): string {
  const y = Number(iso.slice(0, 4));
  const m = Number(iso.slice(5, 7)) - 1 + months;
  return `${y + Math.floor(m / 12)}-${pad((m % 12) + 1)}-${iso.slice(8)}`;
}

const slug = (name: string): string => name.toLowerCase()
  .replace(/[^a-z ]/g, "").trim().replace(/\s+/g, ".");

interface Profile { since: string; source?: RecSource;
  referrer?: string; ask: bigint; pool?: boolean; docs?: string[] }

const CV = (name: string): string =>
  `CV ${name.replace(/ /g, "_")}.pdf`;

/** Per candidate: when they entered the stage, and what they asked. */
const PROFILES: Record<string, Profile> = {
  "cand-001": { since: "2026-08-28", ask: 950000n },
  "cand-002": { since: "2026-07-30", ask: 1000000n, pool: true },
  "cand-003": { since: "2026-07-26", ask: 900000n },
  "cand-004": { since: "2026-10-22", ask: 3100000n },
  "cand-005": { since: "2026-10-14", ask: 3000000n },
  "cand-006": { since: "2026-10-20", ask: 3400000n },
  "cand-007": { since: "2026-10-23", ask: 2900000n },
  "cand-008": { since: "2026-10-21", ask: 1700000n },
  "cand-009": { since: "2026-10-09", ask: 1900000n, pool: true },
  "cand-010": { since: "2026-10-26", ask: 1650000n },
  "cand-011": { since: "2026-10-02", ask: 2100000n },
  "cand-012": { since: "2026-10-15", ask: 1800000n },
  "cand-013": { since: "2026-10-23", ask: 1750000n },
};

interface Extra { id: string; name: string; nat: string; req: string;
  stage: CandidateStage; applied: string; since: string;
  source: RecSource; referrer?: string; ask: bigint; pool: boolean;
  note: string }

/** People added for the talent pool and a referral in progress. */
const EXTRAS: readonly Extra[] = [
  { id: "cand-014", name: "Noor Al Mazrouei", nat: "AE", req: "req-002",
    stage: "rejected", applied: "2026-10-02", since: "2026-10-16",
    source: "Job portal", ask: 3000000n, pool: true,
    note: "Reached the final interview; another candidate fitted the " +
      "client book more closely. Happy to be kept in the pool." },
  { id: "cand-015", name: "Sana Qureshi", nat: "PK", req: "req-003",
    stage: "withdrawn", applied: "2026-09-12", since: "2026-10-05",
    source: "Agency", ask: 1800000n, pool: true,
    note: "Withdrew for a move abroad; asked to be told of later roles." },
  { id: "cand-016", name: "Omar Haddad", nat: "JO", req: "req-002",
    stage: "applied", applied: "2026-10-26", since: "2026-10-26",
    source: "Referral", referrer: "emp-017", ask: 3100000n, pool: false,
    note: "Referred by a colleague in Operations." },
  { id: "cand-017", name: "Priya Nair", nat: "IN", req: "req-003",
    stage: "screening", applied: "2026-10-19", since: "2026-10-21",
    source: "Job portal", ask: 1700000n, pool: false,
    note: "CV under review." }];

const CONSENT = "Applied for a specific role; the data is kept for " +
  "recruiting for that role only.";
const POOL_CONSENT = "Asked to be kept in the talent pool; consent " +
  "recorded in the app.";

/** Every candidate with the recruiting extras laid on the WP3 data. */
export function recCandidates(c: DemoCompany): RecCandidate[] {
  const base = movesDataOf(c).candidates.map((x): RecCandidate => {
    const p = PROFILES[x.id]!;
    const source = x.source as RecSource;
    const closed = x.stage === "rejected" || x.stage === "withdrawn" ||
      x.stage === "hired";
    const stageSince = p.since;
    return { id: x.id, name: x.name, nationality: x.nationality,
      uaeNational: x.nationality === "AE", requisitionId:
      x.requisitionId, stage: x.stage, appliedIso: x.appliedOn.iso,
      stageSinceIso: stageSince, source,
      referrerId: p.referrer ?? null,
      email: `${slug(x.name)}@mail.example`,
      phone: `+971 50 555 ${pad(10 + Number(x.id.slice(-3)))}${pad(
        20 + Number(x.id.slice(-3)))}`,
      cvFile: CV(x.name), documents: p.docs ?? [CV(x.name)],
      expectation: fils(p.ask), note: x.note, offerId: x.offerId,
      employeeId: x.employeeId, consentNote: p.pool === true
        ? POOL_CONSENT : CONSENT,
      keepUntilIso: addMonthsIso(closed ? stageSince : x.appliedOn.iso,
        p.pool === true ? REC_DEFAULTS.poolMonths : REC_DEFAULTS.keepMonths),
      pool: p.pool === true };
  });
  const extra = EXTRAS.map((x): RecCandidate => ({ id: x.id, name: x.name,
    nationality: x.nat, uaeNational: x.nat === "AE",
    requisitionId: x.req, stage: x.stage, appliedIso: x.applied,
    stageSinceIso: x.since, source: x.source,
    referrerId: x.referrer ?? null, email: `${slug(x.name)}@mail.example`,
    phone: `+971 50 555 ${pad(40 + Number(x.id.slice(-2)))}` +
      pad(60 + Number(x.id.slice(-2))), cvFile: CV(x.name),
    documents: [CV(x.name)], expectation: fils(x.ask), note: x.note,
    offerId: null, employeeId: null, consentNote: x.pool ? POOL_CONSENT
      : CONSENT, keepUntilIso: addMonthsIso(x.since, x.pool
      ? REC_DEFAULTS.poolMonths : REC_DEFAULTS.keepMonths),
    pool: x.pool }));
  return [...base, ...extra];
}

const TIMES: readonly string[] = ["10:30", "11:30", "14:00", "15:00"];

/** The panel for the nth interview of a candidate's requisition. */
function panelFor(c: DemoCompany, reqId: string, index: number,
  interviewId: string): string[] {
  const req = movesDataOf(c).requisitions.find((r) => r.id === reqId)!;
  const stages = stagesTemplate(c, req.hiringManagerId);
  const ids = stages[Math.min(index, stages.length - 1)]!.panel
    .map((p) => p.id);
  // The Operations manager sits on one second round (cross-team view).
  return interviewId === "cand-005-i2" ? [...ids, "emp-016"] : ids;
}

const STAGE_NAMES: readonly string[] = ["Screening call",
  "Interview with the hiring manager", "Final interview"];

/** The interviews of every seeded candidate, booked and done. */
export function recInterviews(c: DemoCompany): RecInterview[] {
  const out: RecInterview[] = [];
  for (const cand of movesDataOf(c).candidates) {
    cand.interviews.forEach((iv, i) => {
      const id = `${cand.id}-i${i + 1}`;
      // A round waiting for feedback is the hiring manager's round.
      const round = iv.outcome === "awaiting-feedback" ? 1 : i;
      const status = iv.outcome === "scheduled" ? "booked" as const
        : iv.outcome === "awaiting-feedback" ? "awaiting" as const
          : "done" as const;
      out.push({ id, candidateId: cand.id,
        stageName: STAGE_NAMES[Math.min(round, 2)]!, iso: iv.date.iso,
        time: TIMES[(Number(cand.id.slice(-3)) + i) % TIMES.length]!,
        panelIds: panelFor(c, cand.requisitionId, round, id), status,
        outcome: iv.outcome === "pass" ? "pass"
          : iv.outcome === "fail" ? "fail" : null });
    });
  }
  return out;
}

const COMMON: readonly [string, string, number][] = [
  ["communication", "Communication", 15],
  ["judgement", "Judgement and decisions", 10],
  ["integrity", "Integrity and conduct", 15]];

/** Competencies for a role: its profile duties, then three common. */
export function recCompetencies(c: DemoCompany, jobKey: string)
  : RecCompetency[] {
  const duties = roleProfile(c, jobKey)?.responsibilities ?? [];
  const each = duties.length === 0 ? 0 : Math.floor(60 / duties.length);
  const rest = duties.length === 0 ? 0 : 60 - each * duties.length;
  const role = duties.length === 0 ? [{ id: "role", label:
    `${jobTitleText(jobKey)} skills`, weight: 60, fromProfile: false }]
    : duties.map((d, i) => ({ id: `duty-${i + 1}`, label: d,
      weight: each + (i === 0 ? rest : 0), fromProfile: true }));
  return [...role, ...COMMON.map(([id, label, weight]) => ({ id, label,
    weight, fromProfile: false }))];
}

/** Scorecards already filed for finished and awaiting interviews. */
export function recScorecards(c: DemoCompany): RecScorecard[] {
  const out: RecScorecard[] = [];
  const cands = movesDataOf(c).candidates;
  for (const iv of recInterviews(c)) {
    if (iv.status === "booked") continue;
    const cand = cands.find((x) => x.id === iv.candidateId)!;
    const req = movesDataOf(c).requisitions.find((r) =>
      r.id === cand.requisitionId)!;
    const comps = recCompetencies(c, req.jobKey);
    // The awaiting interview has one card in and one missing.
    const who = iv.status === "awaiting" ? iv.panelIds.slice(0, 1)
      : iv.panelIds;
    who.forEach((pid, j) => {
      const base = iv.outcome === "fail" ? 2 : 4;
      const ratings: Record<string, number> = {};
      comps.forEach((k, n) => {
        ratings[k.id] = Math.max(1, Math.min(5,
          base + ((n + j) % 3 === 0 ? -1 : (n + j) % 3 === 1 ? 0 : 1)));
      });
      out.push({ id: `${iv.id}-s${j + 1}`, interviewId: iv.id,
        interviewerId: pid, ratings, recommendation: iv.outcome === "fail"
          ? "no" : iv.status === "awaiting" ? "maybe" : "yes",
        comment: iv.outcome === "fail" ? "Evidence below the level the " +
          "role needs on the main duties." : "Gave clear examples on the " +
          "main duties.", onIso: iv.iso });
    });
  }
  return out;
}

export interface RecEmiratisation {
  headcount: number;
  uaeNationals: number;
  asOf: string;
}

/** Active headcount and UAE nationals today, from the staff list. */
export function recEmiratisation(c: DemoCompany): RecEmiratisation {
  const active = c.employees.filter((e) => e.joiningDate <= AS_OF &&
    (e.leavingDate === null || e.leavingDate > AS_OF));
  return { headcount: active.length, asOf: AS_OF, uaeNationals:
    active.filter((e) => e.nationality === "AE").length };
}

export const REC_EMIRATISATION_NOTE = (): string => "The target is " +
  `${theEmployer()}'s own setting, to confirm with ${theEmployer()}. It ` +
  "is not a legal finding, and no fine is worked out here.";

export interface RecProbation { endIso: string | null;
  noticeDeadlineIso: string | null }

/** Probation end and the employer's last notice day, from the engine. */
export function recProbation(joiningIso: string, months: number)
  : RecProbation {
  const r = calculateProbation({ joiningDate: joiningIso,
    probationMonths: months }, EMPLOYMENT_PACKS).value;
  return { endIso: r.probationEndDate,
    noticeDeadlineIso: r.employerNoticeDeadline };
}

/** A contract notice period checked by the engine: null when fine,
 * else the engine's own sentence. */
export function recNoticeCheck(days: number, onIso: string)
  : string | null {
  try {
    validateContractNotice(days, onIso, EMPLOYMENT_PACKS);
    return null;
  } catch (e) {
    return e instanceof Error ? e.message : "The notice period is not valid.";
  }
}
