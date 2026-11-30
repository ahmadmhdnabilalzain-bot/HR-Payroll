import {
  SEED_ANSWERS,
  SEED_CYCLE,
  SEED_RATERS,
  SEED_RELEASED,
  SEED_SUBJECTS,
} from "./seed";
import type { R360Event } from "./state";
import type {
  CycleView360,
  Rater,
  RaterGroup,
  SubjectView,
} from "./model";

/**
 * The 360 cycles as the screens read them: the seeded cycle, then
 * every step in the log applied in order. Pure over (log, who is
 * whose manager). Who may see what is decided in access.ts, never
 * here; the aggregate maths are in aggregate.ts.
 */
export interface Source {
  log: readonly R360Event[];
  managerOf(personId: string): string | null;
  asOf: string;
}

function blank(cycleId: string, subjectId: string,
  managerOf: Source["managerOf"]): SubjectView {
  return { cycleId, subjectId, managerId: managerOf(subjectId),
    raters: [], answers: [], released: false };
}

function seeded(src: Source): CycleView360 {
  const subjects = SEED_SUBJECTS.map((id) => {
    const v = blank(SEED_CYCLE.id, id, src.managerOf);
    return { ...v,
      raters: SEED_RATERS.filter((r) => r.subjectId === id).map((r) =>
        ({ raterId: r.raterId, group: r.group, confirmed: true,
          suggestedBy: null })),
      answers: SEED_ANSWERS.filter((a) => a.subjectId === id).map(
        ({ subjectId: _s, ...a }) => a),
      released: SEED_RELEASED.includes(id) };
  });
  return { ...SEED_CYCLE, state: "open", subjects, made: false };
}

type Edit = (v: SubjectView) => SubjectView;

function withRater(v: SubjectView, r: Rater): SubjectView {
  const taken = r.raterId === v.subjectId || r.raterId === v.managerId ||
    v.raters.some((x) => x.raterId === r.raterId);
  return taken ? v : { ...v, raters: [...v.raters, r] };
}

const editSubject = (cs: CycleView360[], cycleId: string,
  subjectId: string, f: Edit): CycleView360[] =>
  cs.map((c) => c.id !== cycleId ? c : { ...c, subjects: c.subjects.map(
    (v) => v.subjectId === subjectId ? f(v) : v) });

function apply(cs: CycleView360[], e: R360Event, src: Source)
  : CycleView360[] {
  switch (e.kind) {
    case "open": return [...cs, { id: e.cycleId, name: e.name,
      appraisalCycleId: e.appraisalCycleId, minRaters: e.minRaters,
      state: "open", openedOn: e.on, made: true,
      subjects: e.subjectIds.map((id) =>
        blank(e.cycleId, id, src.managerOf)) }];
    case "suggest": return editSubject(cs, e.cycleId, e.subjectId,
      (v) => withRater(v, { raterId: e.raterId, group: e.group,
        confirmed: false, suggestedBy: e.by }));
    case "pick": return editSubject(cs, e.cycleId, e.subjectId,
      (v) => withRater({ ...v, raters: v.raters.filter((x) =>
        x.raterId !== e.raterId || x.confirmed) }, { raterId: e.raterId,
        group: e.group, confirmed: true, suggestedBy: null }));
    case "confirm": return editSubject(cs, e.cycleId, e.subjectId,
      (v) => ({ ...v, raters: v.raters.map((x) => x.raterId === e.raterId
        ? { ...x, confirmed: true } : x) }));
    case "drop": return editSubject(cs, e.cycleId, e.subjectId,
      (v) => ({ ...v, raters: v.raters.filter((x) =>
        x.raterId !== e.raterId), answers: v.answers.filter((a) =>
        a.raterId !== e.raterId) }));
    case "answer": return editSubject(cs, e.cycleId, e.subjectId,
      (v) => ({ ...v, answers: [...v.answers.filter((a) =>
        a.raterId !== e.raterId), { raterId: e.raterId, scores: e.scores,
        comments: e.comments, on: e.on }] }));
    case "close": return cs.map((c) => c.id === e.cycleId
      ? { ...c, state: "closed" } : c);
    case "release": return editSubject(cs, e.cycleId, e.subjectId,
      (v) => ({ ...v, released: true }));
    default: return cs;
  }
}

/** Every 360 cycle, seeded first, in the order they were opened. */
export function cyclesOf(src: Source): CycleView360[] {
  return [...src.log].sort((a, b) => a.seq - b.seq).reduce(
    (cs, e) => apply(cs, e, src), [seeded(src)]);
}

export const subjectOf = (cs: readonly CycleView360[], cycleId: string,
  subjectId: string): SubjectView | undefined => cs.find((c) =>
  c.id === cycleId)?.subjects.find((v) => v.subjectId === subjectId);

/** A request for the person to rate someone: who, which cycle, done. */
export interface Request { cycleId: string; cycleName: string;
  subjectId: string; group: RaterGroup; done: boolean }

/** What a person is asked to rate, in open cycles only. */
export function requestsFor(cs: readonly CycleView360[], me: string)
  : Request[] {
  return cs.filter((c) => c.state === "open").flatMap((c) =>
    c.subjects.flatMap((v): Request[] => {
      const r = v.raters.find((x) => x.raterId === me && x.confirmed);
      const group: RaterGroup | null = r !== undefined ? r.group
        : v.managerId === me ? "manager" : null;
      return group === null ? [] : [{ cycleId: c.id, cycleName: c.name,
        subjectId: v.subjectId, group,
        done: v.answers.some((a) => a.raterId === me) }];
    }));
}
