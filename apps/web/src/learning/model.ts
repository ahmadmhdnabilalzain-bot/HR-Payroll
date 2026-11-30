import type { Person } from "../demo/data/people-types";
import type { TrainingRecord } from "../demo/data/talent-types";
import { COURSES, PATHS } from "./courses";
import { addMonths, daysBetween } from "./dates";
import { seedCerts, seedEnrols } from "./seed";
import type { LearnEvent } from "./state";
import type { Cert, Course, EnrolState, Path, SeedEnrol } from "./types";

/**
 * The learning picture: the seed, then the log applied in order. Pure:
 * the same people, records and log always give the same view. A step
 * that cannot apply (a second enrolment, a decision with no claim) is
 * skipped here; the screens refuse it first with a plain sentence
 * (check.ts), so nothing is lost silently.
 */
export interface Claim {
  on: string;
  score: number | null;
  proof: string;
  note: string;
}

export interface Enrol {
  id: string;
  personId: string;
  courseId: string;
  assignedOn: string;
  dueOn: string | null;
  state: EnrolState;
  completedOn: string | null;
  score: number | null;
  proof: string | null;
  confirmedBy: string | null;
  /** What the person sent in, while it waits to be confirmed. */
  claim: Claim | null;
  /** Why it was declined (the person sees it and may send it again). */
  declineNote: string;
  pathId: string | null;
  self: boolean;
  assignedBy: string;
  /** The day a completion lapses; null when it never does. */
  expiresOn: string | null;
}

export interface Nudge {
  seq: number;
  personId: string;
  courseId: string;
  by: string;
  on: string;
}

export interface LearnView {
  asOf: string;
  courses: readonly Course[];
  paths: readonly Path[];
  people: readonly Person[];
  enrols: readonly Enrol[];
  certs: readonly Cert[];
  nudges: readonly Nudge[];
  course(id: string): Course | undefined;
  path(id: string): Path | undefined;
  person(id: string): Person | undefined;
  enrol(personId: string, courseId: string): Enrol | undefined;
}

export const keyOf = (personId: string, courseId: string): string =>
  `${personId}:${courseId}`;

const expiryOf = (c: Course | undefined, on: string): string | null =>
  c === undefined || c.validityMonths === null ? null
    : addMonths(on, c.validityMonths);

function fromSeed(x: SeedEnrol, c: Course | undefined, hr: string): Enrol {
  const review = x.state === "review";
  return { id: keyOf(x.personId, x.courseId), personId: x.personId,
    courseId: x.courseId, assignedOn: x.assignedOn, dueOn: x.dueOn,
    state: x.state, completedOn: review ? null : x.completedOn,
    score: x.score, proof: x.proof, confirmedBy: x.confirmedBy,
    claim: review && x.completedOn !== null ? { on: x.completedOn,
      score: x.score, proof: x.proof ?? "", note: "" } : null,
    declineNote: "", pathId: null, self: false, assignedBy: hr,
    expiresOn: x.state === "completed" && x.completedOn !== null
      ? expiryOf(c, x.completedOn) : null };
}

/** A completion that has lapsed on a day may be assigned again. */
export const lapsed = (e: Enrol, on: string): boolean =>
  e.state === "completed" && e.expiresOn !== null &&
  daysBetween(on, e.expiresOn) < 0;

type Table = Map<string, Enrol>;

function assign(t: Table, e: Extract<LearnEvent, { kind: "assign" }>): void {
  for (const courseId of e.courseIds) {
    for (const personId of e.personIds) {
      const old = t.get(keyOf(personId, courseId));
      if (old !== undefined && !lapsed(old, e.on)) continue;
      t.set(keyOf(personId, courseId), { id: keyOf(personId, courseId),
        personId, courseId, assignedOn: e.on, dueOn: e.dueOn,
        state: "assigned", completedOn: null, score: null, proof: null,
        confirmedBy: null, claim: null, declineNote: "",
        pathId: e.pathId, self: false, assignedBy: e.by, expiresOn: null });
    }
  }
}

function enrol(t: Table, e: Extract<LearnEvent, { kind: "enrol" }>,
  c: Course | undefined): void {
  const old = t.get(keyOf(e.by, e.courseId));
  if (c === undefined || c.mandatory) return;
  if (old !== undefined && !lapsed(old, e.on)) return;
  t.set(keyOf(e.by, e.courseId), { id: keyOf(e.by, e.courseId),
    personId: e.by, courseId: e.courseId, assignedOn: e.on, dueOn: null,
    state: "assigned", completedOn: null, score: null, proof: null,
    confirmedBy: null, claim: null, declineNote: "", pathId: null,
    self: true, assignedBy: e.by, expiresOn: null });
}

function claim(t: Table, e: Extract<LearnEvent, { kind: "claim" }>): void {
  const old = t.get(keyOf(e.by, e.courseId));
  if (old === undefined || (old.state !== "assigned" &&
    old.state !== "declined")) return;
  t.set(old.id, { ...old, state: "review", claim: { on: e.completedOn,
    score: e.score, proof: e.proof, note: e.note }, declineNote: "" });
}

function decide(t: Table, e: Extract<LearnEvent, { kind: "decide" }>,
  c: Course | undefined): void {
  const old = t.get(keyOf(e.personId, e.courseId));
  if (old === undefined || old.state !== "review" || old.claim === null) {
    return;
  }
  if (e.decision === "decline") {
    t.set(old.id, { ...old, state: "declined", claim: null,
      declineNote: e.note });
    return;
  }
  t.set(old.id, { ...old, state: "completed", completedOn: old.claim.on,
    score: old.claim.score, proof: old.claim.proof, claim: null,
    confirmedBy: e.by, expiresOn: expiryOf(c, old.claim.on) });
}

export interface BuildIn {
  people: readonly Person[];
  records: readonly TrainingRecord[];
  log: readonly LearnEvent[];
  asOf: string;
  /** The HR manager: the seed's assigner and certificate uploader. */
  hrId: string;
}

export function buildView(i: BuildIn): LearnView {
  const byCourse = new Map(COURSES.map((c) => [c.id, c]));
  const t: Table = new Map();
  for (const x of seedEnrols(i.people, i.records, i.asOf)) {
    t.set(keyOf(x.personId, x.courseId),
      fromSeed(x, byCourse.get(x.courseId), i.hrId));
  }
  const certs = seedCerts(i.people, i.asOf, i.hrId);
  const nudges: Nudge[] = [];
  for (const e of i.log) {
    switch (e.kind) {
      case "assign": assign(t, e); break;
      case "enrol": enrol(t, e, byCourse.get(e.courseId)); break;
      case "claim": claim(t, e); break;
      case "decide": decide(t, e, byCourse.get(e.courseId)); break;
      case "cert": certs.push({ id: `cert-${String(e.seq)}`,
        personId: e.personId, courseId: e.courseId, title: e.title,
        issuedOn: e.issuedOn, expiresOn: e.expiresOn,
        fileName: e.fileName, uploadedBy: e.by, uploadedOn: e.on });
        break;
      case "nudge": nudges.push({ seq: e.seq, personId: e.personId,
        courseId: e.courseId, by: e.by, on: e.on }); break;
    }
  }
  const people = i.people.filter((p) => p.status !== "left");
  const rows = [...t.values()];
  return { asOf: i.asOf, courses: COURSES, paths: PATHS, people,
    enrols: rows, certs, nudges,
    course: (id) => byCourse.get(id),
    path: (id) => PATHS.find((p) => p.id === id),
    person: (id) => i.people.find((p) => p.id === id),
    enrol: (p, c) => t.get(keyOf(p, c)) };
}
