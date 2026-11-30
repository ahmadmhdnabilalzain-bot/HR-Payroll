import type { Answer, RaterGroup, Scores } from "./model";

/**
 * The seeded 360 cycle for the demo people (fictional). It feeds the
 * Q4 branches and operations review. Jose Reyes has three peer answers
 * (shown), two "other" raters (below the minimum, so hidden) and a
 * manager who has not answered yet. Rafiq Hossain has two peer answers
 * and one peer (Jose) still to answer: the group crosses the minimum
 * when Jose sends his. Arjun Menon, the manager, has four report
 * answers and the General manager's, and is released.
 */
export const SEED_CYCLE = { id: "r360-q4-2026",
  name: "360 feedback, Q4 2026", appraisalCycleId: "cyc-2026-q4",
  minRaters: 3, openedOn: "2026-10-12" } as const;

interface SeedRater { subjectId: string; raterId: string;
  group: RaterGroup }

export const SEED_SUBJECTS: readonly string[] = ["emp-017", "emp-018",
  "emp-016"];

const r = (subjectId: string, group: RaterGroup, ...ids: string[])
  : SeedRater[] => ids.map((raterId) => ({ subjectId, raterId, group }));

export const SEED_RATERS: readonly SeedRater[] = [
  ...r("emp-017", "peer", "emp-018", "emp-019", "emp-020"),
  ...r("emp-017", "other", "emp-028", "emp-005"),
  ...r("emp-018", "peer", "emp-017", "emp-019", "emp-020"),
  ...r("emp-016", "report", "emp-017", "emp-018", "emp-019", "emp-020"),
  ...r("emp-016", "other", "emp-021"),
];

const sc = (a: number, b: number, c: number, d: number, e: number)
  : Scores => ({ communication: a, teamwork: b, ownership: c,
  quality: d, support: e });

interface SeedAnswer extends Answer { subjectId: string }
const ans = (subjectId: string, raterId: string, scores: Scores,
  line: string): SeedAnswer => ({ subjectId, raterId, scores,
  comments: { communication: line }, on: "2026-10-20" });

/** Answers in. Who has not answered is left out. */
export const SEED_ANSWERS: readonly SeedAnswer[] = [
  ans("emp-017", "emp-018", sc(4, 5, 4, 4, 5), "Always shares updates."),
  ans("emp-017", "emp-019", sc(4, 4, 3, 4, 4), "Clear in a handover."),
  ans("emp-017", "emp-020", sc(5, 5, 4, 4, 4), "Easy to ask for help."),
  ans("emp-017", "emp-005", sc(3, 4, 4, 4, 3), "Replies late at times."),
  ans("emp-018", "emp-019", sc(3, 4, 4, 3, 3), "Good with branch staff."),
  ans("emp-018", "emp-020", sc(4, 4, 3, 4, 4), "Careful with detail."),
  ans("emp-018", "emp-016", sc(4, 4, 4, 4, 3), "Steady and reliable."),
  ans("emp-016", "emp-017", sc(4, 4, 5, 4, 4), "Backs the team."),
  ans("emp-016", "emp-018", sc(4, 5, 4, 4, 5), "Gives clear direction."),
  ans("emp-016", "emp-019", sc(3, 4, 4, 4, 4), "Fair with rotas."),
  ans("emp-016", "emp-020", sc(4, 4, 4, 5, 4), "Makes time to coach."),
  ans("emp-016", "emp-001", sc(4, 4, 5, 4, 4), "Owns the branch plan."),
];

/** Subjects whose results HR has already released to them. */
export const SEED_RELEASED: readonly string[] = ["emp-016"];
