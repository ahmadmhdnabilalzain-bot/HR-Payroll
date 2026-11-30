import { isOffice, type DeskCtx, type Viewer } from "../ctx";
import { entriesOf, type DeskEntry, type DeskSlice } from "../log";
import { IDEA } from "./id";
import type { TrackerItem, WorkTrackerPort } from "./port";

export { IDEA };

/** Office seats only: the screen lists the company's own task titles. */
export const mayOpen = (v: Viewer): boolean => !v.readOnly && isOffice(v);

/** The words left out before titles are compared (English). */
export const STOP_WORDS: readonly string[] = ["a", "an", "and", "as", "at",
  "be", "by", "for", "from", "in", "into", "is", "it", "of", "on", "or",
  "our", "the", "their", "to", "up", "with"];

/** A pair needs at least this many shared words, whatever the score. */
export const MIN_SHARED = 2;

/** The starting overlap, in percent. The company sets its own. */
export const DEFAULT_PCT = 50;
export const MIN_PCT = 10;
export const MAX_PCT = 100;

export const clampPct = (n: number): number => Number.isFinite(n)
  ? Math.min(MAX_PCT, Math.max(MIN_PCT, Math.round(n))) : DEFAULT_PCT;

/** Lower case, split on anything that is not a letter or a digit, drop
 * stop words and one-letter words, keep each word once, sorted. */
export function tokens(title: string): string[] {
  const stop = new Set(STOP_WORDS);
  const out = title.toLowerCase().split(/[^\p{L}\p{N}]+/u)
    .filter((w) => w.length > 1 && !stop.has(w));
  return [...new Set(out)].sort();
}

export interface Score {
  tokensA: string[];
  tokensB: string[];
  shared: string[];
  /** Words in either title, counted once. */
  union: number;
  /** shared.length * 100 / union, rounded to a whole percent. */
  pct: number;
}

export function scoreOf(a: string, b: string): Score {
  const tokensA = tokens(a);
  const tokensB = tokens(b);
  const inB = new Set(tokensB);
  const shared = tokensA.filter((w) => inB.has(w));
  const union = tokensA.length + tokensB.length - shared.length;
  return { tokensA, tokensB, shared, union,
    pct: union === 0 ? 0 : Math.round(shared.length * 100 / union) };
}

/** Whole numbers only: shared * 100 >= setting * union. */
export const meets = (s: Score, setting: number): boolean =>
  s.shared.length >= MIN_SHARED && s.shared.length * 100 >=
    setting * s.union;

export type PairState = "to-look-at" | "talk" | "not-dup";

export interface Pair {
  /** `<id>_<id>`, the two item ids in order. */
  ref: string;
  a: TrackerItem;
  b: TrackerItem;
  score: Score;
  state: PairState;
  taskId: string | null;
}

export interface Picture {
  adapterId: string;
  demo: boolean;
  /** Open or in-progress items with a team, created by today. */
  considered: number;
  /** How many items the adapter returned, done ones included. */
  returned: number;
  teams: number;
  setting: number;
  /** True once the company has entered its own setting. */
  entered: boolean;
  pairs: Pair[];
}

/** The company's setting: the latest entry, else the starting value. */
export function settingOf(s: DeskSlice): { pct: number; entered: boolean } {
  const e = entriesOf(s, IDEA, "dup-setting").at(-1);
  return e === undefined ? { pct: DEFAULT_PCT, entered: false }
    : { pct: clampPct(Number(e.data["pct"])), entered: true };
}

/** Task ids the radar's own "talk" step booked (left out of reading). */
export const bookedIds = (s: DeskSlice): Set<string> => new Set(
  entriesOf(s, IDEA, "dup-talk").map((e) => String(e.data["taskId"])));

const pairRef = (a: TrackerItem, b: TrackerItem): string =>
  `${a.id}_${b.id}`;

/**
 * Possible overlap across teams. Only items not done, with a team and
 * created by today, are read; two items of the SAME team are never
 * paired. The score is the share of words the two titles have in
 * common (Jaccard: shared words over all words used by either). A pair
 * is listed when it has at least two shared words and its score reaches
 * the company's setting. A person marks it "not a duplicate" or books a
 * talk between the teams; nothing is merged, closed or judged.
 */
export function picture(c: DeskCtx, s: DeskSlice, port: WorkTrackerPort)
  : Picture {
  const { pct, entered } = settingOf(s);
  const items = port.items().filter((x) => x.status !== "done" &&
    x.team.trim() !== "" && x.created <= c.asOf);
  const ordered = [...items].sort((x, y) => x.id.localeCompare(y.id));
  const pairs: Pair[] = [];
  ordered.forEach((a, i) => ordered.slice(i + 1).forEach((b) => {
    if (a.team.trim().toLowerCase() === b.team.trim().toLowerCase()) return;
    const score = scoreOf(a.title, b.title);
    if (!meets(score, pct)) return;
    const ref = pairRef(a, b);
    const last = stateOf(s, ref);
    pairs.push({ ref, a, b, score, state: last.state,
      taskId: last.taskId });
  }));
  pairs.sort((x, y) => y.score.pct - x.score.pct ||
    x.ref.localeCompare(y.ref));
  return { adapterId: port.adapter.id, demo: port.adapter.demo,
    considered: items.length, returned: port.items().length,
    teams: new Set(items.map((x) => x.team.trim().toLowerCase())).size,
    setting: pct, entered, pairs };
}

function stateOf(s: DeskSlice, ref: string)
  : { state: PairState; taskId: string | null } {
  const e: DeskEntry | undefined = s.desk.log.filter((x) =>
    x.idea === IDEA && x.ref === ref &&
    (x.kind === "dup-talk" || x.kind === "dup-not")).at(-1);
  if (e === undefined) return { state: "to-look-at", taskId: null };
  return e.kind === "dup-not" ? { state: "not-dup", taskId: null }
    : { state: "talk", taskId: String(e.data["taskId"] ?? "") || null };
}

export const toLookAt = (p: Picture): Pair[] =>
  p.pairs.filter((x) => x.state === "to-look-at");

/** The task that gets the two teams talking. No person is named in it
 * beyond the team labels; the note lists the shared words. */
export function talkTask(p: Pair, today: string, say: (k: string,
  v?: Record<string, string | number>) => string)
  : { title: string; dueDate: string; note: string } {
  return { title: say("dup.taskTitle", { a: p.a.team, b: p.b.team }),
    dueDate: today,
    note: say("dup.taskNote", { a: p.a.team, b: p.b.team,
      ta: p.a.title, tb: p.b.title, words: p.score.shared.join(", "),
      pct: p.score.pct }) };
}
