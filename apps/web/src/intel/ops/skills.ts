import type { OpsEvent } from "../../demo/intel-ops-state";
import type { Ctx } from "./source";
import { theEmployer } from "../../tenant/say";

/**
 * The skills graph (spec idea 2), opt-in. A skill is a SUGGESTION until
 * its owner confirms or types it; nothing sensitive is ever derived
 * (register L08). Sources are the app's own records: the skill matrix
 * (years with the employer), training done, and the person's own goals. No
 * scraping and no profile from outside. Internal gigs are offered with
 * the person's consent: only a "Yes" puts them on one, and a "No" is
 * not shown to the poster as a reason.
 */
export type SkillState = "suggested" | "confirmed" | "edited" | "typed";

export interface PersonSkill {
  /** A catalogue id, `course:<id>`, `goal:<id>` or `typed:<name>`. */
  key: string;
  name: string;
  level: number;
  source: string;
  state: SkillState;
}

/** Courses that stand for a catalogue skill; the rest are named. */
const COURSE_SKILL: Readonly<Record<string, string>> = {
  "tr-data": "sk-data", "tr-aml": "sk-aml", "tr-lead": "sk-leading" };

const lastOf = <K extends OpsEvent["kind"]>(log: readonly OpsEvent[],
  kind: K, pick: (e: Extract<OpsEvent, { kind: K }>) => boolean)
  : Extract<OpsEvent, { kind: K }> | undefined =>
  [...log].reverse().find((e): e is Extract<OpsEvent, { kind: K }> =>
    e.kind === kind && pick(e as Extract<OpsEvent, { kind: K }>));

export const optedIn = (c: Ctx, id: string): boolean =>
  lastOf(c.s.ops.log, "skill-opt", (e) => e.employeeId === id)?.optIn ??
  false;

/** What the records suggest for a person (before they confirm). */
function suggestions(c: Ctx, id: string): PersonSkill[] {
  const out: PersonSkill[] = [];
  const row = c.d.talent.skillMatrix().find((r) => r.employeeId === id);
  for (const x of row?.skills ?? []) {
    out.push({ key: x.skillId, name: x.name, level: x.held,
      source: `Years in ${theEmployer()} (skill matrix)`,
      state: "suggested" });
  }
  for (const r of c.d.talent.records({ employeeId: id })) {
    if (r.status !== "done") continue;
    const cat = COURSE_SKILL[r.courseId];
    if (cat !== undefined && out.some((o) => o.key === cat)) continue;
    out.push({ key: cat ?? `course:${r.courseId}`,
      name: cat === undefined ? r.courseName
        : c.d.talent.skills().find((s) => s.id === cat)?.name ?? r.courseName,
      level: 2, source: `Training done: ${r.courseName}`,
      state: "suggested" });
  }
  for (const g of c.d.team.goals()) {
    if (g.employeeId !== id || g.kind !== "individual") continue;
    out.push({ key: `goal:${g.id}`, name: g.title, level: 2,
      source: `Your goal: ${g.title}`, state: "suggested" });
  }
  return out;
}

/** The person's skills as they stand: suggestions with their own say. */
export function skillsOf(c: Ctx, id: string): PersonSkill[] {
  const log = c.s.ops.log.filter((e) => e.kind === "skill-set" &&
    e.employeeId === id) as Extract<OpsEvent, { kind: "skill-set" }>[];
  const byKey = new Map<string, PersonSkill>();
  for (const sg of suggestions(c, id)) byKey.set(sg.key, sg);
  for (const e of log) {
    const was = byKey.get(e.skillId);
    if (e.level === null) { byKey.delete(e.skillId); continue; }
    const state: SkillState = e.skillId.startsWith("typed:") ? "typed"
      : was !== undefined && was.level === e.level && was.state !==
        "edited" ? "confirmed" : "edited";
    byKey.set(e.skillId, { key: e.skillId, name: e.name, level: e.level,
      source: was?.source ?? "Added by you", state });
  }
  return [...byKey.values()].sort((a, b) => a.name.localeCompare(b.name));
}

/** The skills others may use: confirmed, typed or edited, opted in. */
export function sharedSkills(c: Ctx, id: string): PersonSkill[] {
  return optedIn(c, id) ? skillsOf(c, id).filter((x) =>
    x.state !== "suggested") : [];
}

/** Who may open this person's skills page content. */
export function maySeeSkills(c: Ctx, id: string): boolean {
  const v = c.viewer;
  if (id === v.me) return true;
  if (v.role === "hr" || v.role === "gm") return true;
  return v.role === "manager" && v.reports.has(id);
}

export interface Gig {
  id: string;
  title: string;
  /** Skill keys the project needs. */
  skills: string[];
  days: number;
  from: string;
  to: string;
  postedBy: string;
}

export type CandidateStatus = "none" | "asked" | "yes" | "unavailable";

export interface Candidate {
  employeeId: string;
  fit: number;
  matched: string[];
  /** What the poster may see: a "No" and an absence read the same. */
  status: CandidateStatus;
}

export const gigsOf = (c: Ctx): Gig[] => c.s.ops.log.flatMap((e) =>
  e.kind === "gig-post" ? [{ id: e.gigId, title: e.title, skills: e.skills,
    days: e.days, from: e.from, to: e.to, postedBy: e.by }] : []);

const onLeave = (c: Ctx, id: string, from: string, to: string): boolean =>
  c.leave.some((l) => l.employeeId === id && l.startDate <= to &&
    l.endDate >= from);

/** Opted-in staff whose own skills fit, free in the window, best first. */
export function candidatesFor(c: Ctx, g: Gig): Candidate[] {
  const out: Candidate[] = [];
  for (const p of c.staff) {
    if (!optedIn(c, p.id) || p.id === g.postedBy) continue;
    const mine = sharedSkills(c, p.id).filter((x) => x.level >= 2);
    const matched = g.skills.filter((k) => mine.some((x) => x.key === k));
    if (matched.length === 0) continue;
    const answer = lastOf(c.s.ops.log, "gig-answer", (e) =>
      e.gigId === g.id && e.employeeId === p.id);
    const asked = c.s.ops.log.some((e) => e.kind === "gig-ask" &&
      e.gigId === g.id && e.employeeId === p.id);
    const free = !onLeave(c, p.id, g.from, g.to);
    const status: CandidateStatus = answer?.yes === true ? "yes"
      : answer !== undefined || !free ? "unavailable"
        : asked ? "asked" : "none";
    out.push({ employeeId: p.id, fit: matched.length, matched, status });
  }
  return out.sort((a, b) => b.fit - a.fit ||
    c.name(a.employeeId).localeCompare(c.name(b.employeeId)));
}

/** Requests waiting for this person's answer. */
export function requestsFor(c: Ctx, id: string): Gig[] {
  return gigsOf(c).filter((g) => c.s.ops.log.some((e) =>
    e.kind === "gig-ask" && e.gigId === g.id && e.employeeId === id) &&
    !c.s.ops.log.some((e) => e.kind === "gig-answer" && e.gigId === g.id &&
      e.employeeId === id));
}
