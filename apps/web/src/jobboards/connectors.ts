import type { JobPost } from "../demo/recruiting-state";
import { DEMO_BOARD, type FailCode } from "../postings/boards";

/**
 * The job-board connectors: four labelled Demo connectors. Each one is
 * simulated; nothing is sent outside the demo and no real board is
 * named or connected. A connector's build rule is the Demo board's rule
 * (postings/boards.ts), plus at most one simulated refusal of its own.
 */
export type JbFail = FailCode | "closing-soon";

export type BuildOutcome = { ok: true; lines: number } |
  { ok: false; reason: JbFail };

export interface Connector {
  id: string;
  name: { en: string; ar: string };
  kind: { en: string; ar: string };
  /** What the connector refuses, in words a reader of the page can check. */
  rule: { en: string; ar: string };
  /** `week` is the demo's date plus seven days (ISO). */
  build(post: JobPost, today: string, week: string): BuildOutcome;
}

const DEMO_LINE = { en: "Refuses a posting a reader could not act on: no " +
  "title, no summary, no duties, no closing date, or a closing date that " +
  "has already passed.",
ar: "يرفض إعلاناً لا يستطيع القارئ التصرف بناءً عليه: بلا مسمى، أو بلا " +
  "ملخص، أو بلا مهام، أو بلا تاريخ إغلاق، أو بتاريخ إغلاق مضى." };

export const CONNECTORS: readonly Connector[] = [
  {
    id: "pro-network",
    name: { en: "Professional network (Demo connector)",
      ar: "شبكة مهنية (موصل تجريبي)" },
    kind: { en: "A simulated professional network for office and " +
      "specialist roles.",
    ar: "شبكة مهنية محاكاة للوظائف المكتبية والمتخصصة." },
    rule: DEMO_LINE,
    build: (post, today) => DEMO_BOARD.build(post, today),
  },
  {
    id: "gulf-one",
    name: { en: "Gulf job board one (Demo connector)",
      ar: "لوحة وظائف الخليج الأولى (موصل تجريبي)" },
    kind: { en: "A simulated regional board for roles across the Gulf.",
      ar: "لوحة إقليمية محاكاة للوظائف في أنحاء الخليج." },
    rule: DEMO_LINE,
    build: (post, today) => DEMO_BOARD.build(post, today),
  },
  {
    id: "gulf-two",
    name: { en: "Gulf job board two (Demo connector)",
      ar: "لوحة وظائف الخليج الثانية (موصل تجريبي)" },
    kind: { en: "A simulated regional board that needs a longer run " +
      "before a closing date.",
    ar: "لوحة إقليمية محاكاة تحتاج مدة أطول قبل تاريخ الإغلاق." },
    rule: { en: "Refuses a posting whose closing date is less than 7 days " +
      "away, in addition to the Demo rule.",
    ar: "يرفض إعلاناً يقل تاريخ إغلاقه عن 7 أيام، إضافة إلى قاعدة العرض " +
      "التجريبي." },
    build(post, today, week) {
      const base = DEMO_BOARD.build(post, today);
      if (!base.ok) return base;
      if (post.closing < week) return { ok: false, reason: "closing-soon" };
      return base;
    },
  },
  {
    id: "general",
    name: { en: "General job board (Demo connector)",
      ar: "لوحة الوظائف العامة (موصل تجريبي)" },
    kind: { en: "A simulated general board for any role.",
      ar: "لوحة عامة محاكاة لأي وظيفة." },
    rule: DEMO_LINE,
    build: (post, today) => DEMO_BOARD.build(post, today),
  },
];

export const connectorById = (id: string): Connector | undefined =>
  CONNECTORS.find((c) => c.id === id);

export const connectorIndex = (id: string): number =>
  CONNECTORS.findIndex((c) => c.id === id);

/** The source word a board's applicant carries on the pipeline. */
export const sourceOf = (c: Connector): string =>
  `Job board: ${c.name.en}`;

/** Fictional applicants only. Names are from this fixed list. */
export const APPLICANTS: readonly string[] = ["Demo applicant Noor",
  "Demo applicant Samir", "Demo applicant Hala", "Demo applicant Karim",
  "Demo applicant Mona", "Demo applicant Tariq", "Demo applicant Reem",
  "Demo applicant Yousef", "Demo applicant Dana", "Demo applicant Faisal",
  "Demo applicant Salma", "Demo applicant Omar"];

/** How many applications a press brings: 1 to 4, from the demo's day of
 * the month, the board's place in the list and how many presses came
 * before. Same date in, same count out. */
export function arrivalCount(on: string, index: number, batch: number)
  : number {
  const day = Number(on.slice(8, 10));
  return 1 + ((day + index + batch) % 4);
}

/** The fictional applicant for one arrival. */
export function applicantOf(index: number, batch: number, i: number)
  : { name: string; email: string; phone: string } {
  const name = APPLICANTS[(batch * 5 + index * 3 + i) %
    APPLICANTS.length]!;
  const slug = `${index}-${batch}-${i}`;
  return { name, email: `demo.applicant.${slug}@example.com`,
    phone: "+971 50 000 0000" };
}
