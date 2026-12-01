import type { JobPost } from "../demo/recruiting-state";
import type { Lang } from "../i18n/types";
import { DEMO_BOARD, type FailCode } from "../postings/boards";
import { BOARD_WORD, CONN, pick, type Pair } from "./words";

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
  name: Pair;
  kind: Pair;
  /** What the connector refuses, in words a reader of the page can check. */
  rule: Pair;
  /** `week` is the demo's date plus seven days (ISO). */
  build(post: JobPost, today: string, week: string): BuildOutcome;
}

export const CONNECTORS: readonly Connector[] = [
  {
    id: "pro-network", name: CONN["pro-network"].name,
    kind: CONN["pro-network"].kind, rule: CONN["pro-network"].rule,
    build: (post, today) => DEMO_BOARD.build(post, today),
  },
  {
    id: "gulf-one", name: CONN["gulf-one"].name,
    kind: CONN["gulf-one"].kind, rule: CONN["gulf-one"].rule,
    build: (post, today) => DEMO_BOARD.build(post, today),
  },
  {
    id: "gulf-two", name: CONN["gulf-two"].name,
    kind: CONN["gulf-two"].kind, rule: CONN["gulf-two"].rule,
    build(post, today, week) {
      const base = DEMO_BOARD.build(post, today);
      if (!base.ok) return base;
      if (post.closing < week) return { ok: false, reason: "closing-soon" };
      return base;
    },
  },
  {
    id: "general", name: CONN.general.name, kind: CONN.general.kind,
    rule: CONN.general.rule,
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

/** The source word as a reader sees it. English is the stored value;
 * Arabic reads the same board's Arabic name. */
export function sourceText(stored: string, lang: Lang): string {
  const hit = CONNECTORS.find((c) => sourceOf(c) === stored);
  if (lang === "en" || hit === undefined) return stored;
  return `${pick(BOARD_WORD.source, lang)}: ${hit.name[lang]}`;
}

/** The applicant note as a reader sees it (stored in English). */
export const noteText = (stored: string, lang: Lang): string =>
  stored === BOARD_WORD.note.en ? pick(BOARD_WORD.note, lang) : stored;

/**
 * Fictional English sample names. They are candidate names: the record
 * holds one name and it shows as stored in every language, like any
 * other candidate's name, so no Arabic form is kept for them.
 */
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
