import type { DemoData } from "../demo/data/types";
import { groupOf, membersOf } from "./people";
import { KUDOS } from "./seed-kudos";
import type { Answers, Kudo, Question, Response, SurveyDef }
  from "./types";

/**
 * The demo's surveys and answers (FICTIONAL, deterministic). Three
 * surveys: a closed one with results, one open now (the demo clock is
 * 27 Oct 2026) and a draft. The closed survey's answers are made from
 * a fixed sequence over the people asked, with a few people not
 * answering, so the numbers never change between runs.
 */

const HR = "emp-028";

const q = (id: string, kind: Question["kind"], text: string,
  options: string[] = []): Question => ({ id, kind, text, options });

const CLOSED_QS: Question[] = [
  q("q1", "rating", "I would recommend this company as a place to work."),
  q("q2", "rating", "My manager gives me feedback I can use."),
  q("q3", "yesno", "I have the tools I need to do my job."),
  q("q4", "single", "What would help you most next quarter?",
    ["Clearer priorities", "Better tools", "More training",
      "Flexible hours"]),
  q("q5", "multi", "Which of these matter most to you?",
    ["Health cover", "Learning time", "Flexible hours", "Transport"]),
  q("q6", "text", "Is there anything else you want us to know?"),
];

const OPEN_QS: Question[] = [
  q("w1", "rating", "My workload this quarter is manageable."),
  q("w2", "yesno", "I take my full breaks most days."),
  q("w3", "single", "How often do you work past your hours?",
    ["Never", "Sometimes", "Often"]),
  q("w4", "text", "What would make your week easier?"),
];

const DRAFT_QS: Question[] = [
  q("d1", "rating", "I understood my role from my first week."),
  q("d2", "yesno", "I met everyone I needed to meet."),
  q("d3", "text", "What would you tell the next person who joins?"),
];

const base = (id: string, title: string, intro: string,
  rest: Partial<SurveyDef>): SurveyDef => ({ id, title, intro,
  audience: { kind: "company" }, anonymous: true, minGroup: 5,
  opensOn: "2026-09-01", closesOn: "2026-09-30", closedNow: false,
  status: "published", questions: [], createdBy: HR, ...rest });

/** Who did not answer the closed survey (so some teams stay small). */
const SKIPPED = new Set(["emp-001", "emp-009", "emp-023", "emp-024",
  "emp-027", "emp-031"]);

const COMMENTS = ["More notice before a change of plan, please.",
  "Good support from my team lead this quarter.",
  "The new tools are better than the old ones.",
  "I would like a clear path to the next grade.",
  "Quieter space for calls would help.",
  "Training sessions could be at a better time."];

/** A small fixed sequence of numbers: the same every run. */
function sequence(seed: number): () => number {
  let x = seed;
  return () => { x = (x * 1103515245 + 12345) % 2147483648; return x; };
}

function answersFor(n: () => number, dept: string): Answers {
  const r = (m: number): number => (n() >> 8) % m;
  const rate = (low: number): number => Math.min(5, Math.max(1, low + r(3)));
  const a: Answers = { q1: rate(3), q2: rate(dept === "dept-ops" ? 2 : 3),
    q3: r(5) === 0 ? "no" : "yes",
    q4: CLOSED_QS[3]!.options[r(4)]!,
    q5: CLOSED_QS[4]!.options.filter((_o, i) => r(3) === 0 || i === r(4)) };
  if (r(5) < 2) a.q6 = COMMENTS[r(COMMENTS.length)]!;
  return a;
}

function closedAnswers(d: DemoData, def: SurveyDef):
  { answered: string[]; responses: Response[] } {
  const n = sequence(2026);
  const people = membersOf(d, def.audience).filter((p) =>
    !SKIPPED.has(p.id));
  const responses = people.map((p): Response => ({
    group: groupOf(d, p.id, def.audience),
    answers: answersFor(n, p.departmentId) }));
  const key = (r: Response): string => JSON.stringify([r.group, r.answers]);
  return { answered: people.map((p) => p.id).sort(),
    responses: responses.sort((a, b) => key(a).localeCompare(key(b))) };
}

export interface Seed {
  surveys: SurveyDef[];
  answered: Record<string, string[]>;
  responses: Record<string, Response[]>;
  kudos: Kudo[];
}

const cache = new WeakMap<DemoData, Seed>();

export function seedOf(d: DemoData): Seed {
  const hit = cache.get(d);
  if (hit !== undefined) return hit;
  const closed = base("sv-q3-engagement", "Q3 engagement check-in",
    "Six short questions on how work feels. Answers are anonymous.",
    { questions: CLOSED_QS });
  const open = base("sv-q4-wellbeing", "Q4 wellbeing and workload",
    "Four questions on workload and breaks. Takes two minutes.",
    { opensOn: "2026-10-20", closesOn: "2026-11-10", questions: OPEN_QS });
  const draft = base("sv-draft-joiners", "Retail new joiner check",
    "A short look at how the first weeks went for new people in Retail.",
    { audience: { kind: "department", departmentId: "dept-retail" },
      anonymous: false, opensOn: "2026-11-02", closesOn: "2026-11-16",
      status: "draft", questions: DRAFT_QS });
  const done = closedAnswers(d, closed);
  const seed: Seed = { surveys: [closed, open, draft],
    answered: { [closed.id]: done.answered },
    responses: { [closed.id]: done.responses }, kudos: KUDOS };
  cache.set(d, seed);
  return seed;
}
