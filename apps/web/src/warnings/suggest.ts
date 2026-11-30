import { daysBetween } from "@payroll/engine";
import type { TimeData } from "../demo/data/time-types";
import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { factsOf, inWindow, type DayFact } from "./facts";
import type { CaseDraft, RuleKind, Rung, WarnCase, WarnSettings }
  from "./state";

/**
 * Suggested warnings: derived, never stored. A rule suggests a letter
 * when a person has `threshold` events inside the window that no case
 * (booked, issued, declined or taken back) has used yet, so a decline
 * does not come back until new events arrive. HR decides every one.
 */
export interface Suggestion {
  /** `${employeeId}:${ruleId}`: the route and the task id. */
  id: string;
  employeeId: string;
  ruleId: RuleKind;
  facts: DayFact[];
  threshold: number;
  windowDays: number;
  /** The step this letter would be on the ladder. */
  rung: Rung;
  nextRung: Rung | null;
  /** Earlier letters have used every step of the ladder. */
  ladderEnded: boolean;
  /** The latest event: the 30-day clock starts there. */
  lastDate: string;
  /** Days left before the discovery limit; negative once past. */
  discoverLeft: number;
}

export const suggestionId = (employeeId: string, ruleId: RuleKind):
  string => `${employeeId}:${ruleId}`;

export function parseSuggestionId(id: string):
  { employeeId: string; ruleId: RuleKind } | null {
  const [employeeId, ruleId, extra] = id.split(":");
  if (employeeId === undefined || extra !== undefined ||
    (ruleId !== "late" && ruleId !== "absence" && ruleId !== "short")) {
    return null;
  }
  return { employeeId, ruleId };
}

/** Where the next letter sits on the ladder for one person. */
export function stepFor(cases: readonly WarnCase[], set: WarnSettings,
  employeeId: string, today: string): { rung: Rung; nextRung: Rung | null;
    ended: boolean } {
  const used = cases.filter((c) => c.employeeId === employeeId &&
    c.sick === undefined && c.status === "issued" &&
    daysBetween(c.issuedOn ?? c.bookedOn, today) <= set.ladderDays)
    .length;
  const last = set.ladder.length - 1;
  const at = Math.min(used, last);
  return { rung: set.ladder[at] ?? "warning",
    nextRung: used < last ? set.ladder[used + 1] ?? null : null,
    ended: used > last };
}

/** Evidence dates a case already holds for this person and rule. */
export const usedDates = (cases: readonly WarnCase[], employeeId: string,
  ruleId: RuleKind): Set<string> => new Set(cases.filter((c) =>
  c.sick === undefined && c.employeeId === employeeId &&
  c.ruleId === ruleId)
  .flatMap((c) => c.evidence));

export function suggestionsFor(d: DemoData, s: DemoState,
  time: TimeData | null, employeeId: string): Suggestion[] {
  const set = s.warnSettings;
  const today = d.people.asOf;
  const person = d.people.person(employeeId);
  if (person === null || person.status === "left") return [];
  const all = factsOf(time, s.absences, employeeId, set);
  const out: Suggestion[] = [];
  for (const rule of set.rules) {
    if (!rule.enabled || rule.threshold < 1) continue;
    const used = usedDates(s.warnCases, employeeId, rule.id);
    const fresh = inWindow(all[rule.id], today, rule.windowDays)
      .filter((f) => !used.has(f.date));
    const last = fresh.at(-1);
    if (last === undefined || fresh.length < rule.threshold) continue;
    const step = stepFor(s.warnCases, set, employeeId, today);
    out.push({ id: suggestionId(employeeId, rule.id), employeeId,
      ruleId: rule.id, facts: fresh, threshold: rule.threshold,
      windowDays: rule.windowDays, rung: step.rung,
      nextRung: step.nextRung, ladderEnded: step.ended,
      lastDate: last.date,
      discoverLeft: set.discoverDays - daysBetween(last.date, today) });
  }
  return out;
}

/** Every suggestion for everyone, oldest event first. */
export function allSuggestions(d: DemoData, s: DemoState,
  time: TimeData | null): Suggestion[] {
  return d.people.people().flatMap((p) => suggestionsFor(d, s, time, p.id))
    .sort((a, b) => a.lastDate.localeCompare(b.lastDate) ||
      a.id.localeCompare(b.id));
}

/** The draft a suggestion becomes when HR books or declines it. */
export function draftOf(g: Suggestion, by: string, on: string,
  letter: { en: string; ar: string }): CaseDraft {
  return { employeeId: g.employeeId, ruleId: g.ruleId, rung: g.rung,
    nextRung: g.nextRung, ladderEnded: g.ladderEnded,
    evidence: g.facts.map((f) => f.date), threshold: g.threshold,
    windowDays: g.windowDays, bookedOn: on, bookedBy: by, letter };
}
