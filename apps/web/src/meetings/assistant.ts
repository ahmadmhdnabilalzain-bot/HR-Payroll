import { findDue } from "./assistDates";
import {
  cleanTitle, capital, nameEntries, startsWithName, stripControl, tidy,
  type NameEntry,
} from "./assistLines";
import type { ProposedTask } from "./model";

/**
 * The Meeting assistant's rules (LEDGER 24dc): plain, written rules,
 * no outside AI call. The same notes always give the same result. The
 * rules are listed in rules.ts and shown to the user as "Rules used".
 */
export interface AssistPerson {
  id: string;
  /** Names the notes may use for this person, any case: full name,
   * first name. */
  names: string[];
}

export interface AssistInput {
  notes: string;
  /** The demo's today, ISO day (the base for "tomorrow", "Sunday"). */
  today: string;
  people: AssistPerson[];
}

export type AssistTask = Omit<ProposedTask, "state" | "taskId">;

export interface AssistResult {
  summary: string[];
  decisions: string[];
  open: string[];
  tasks: AssistTask[];
}

export const MAX_NOTES = 8000;
export const MAX_TASKS = 40;
const MAX_LINE = 160;

type Kind = "task" | "decision" | "open";
interface Hit { kind: Kind; text: string }
interface Found { owner: string | null; text: string; rule: string }

const TASK_PREFIX = /^(?:AI|Action(?:\s+items?)?|Task)\s*[:\-–]\s*/i;
const TODO_PREFIX = /^(?:todo|to-do|to\s+do)\s*[:\-–]\s*/i;
const COLON = /^\s*(?::|[-–—](?=\s))\s*(?:(?:to|will|shall)\s+)?/i;
const MODAL = /^\s+(?:to|will|shall|needs?\s+to|agreed\s+to|should|must)\s+/i;
const AR_MODAL = new RegExp("^\\s+(?:(?:سوف\\s+)?(?:ي|ت)قوم|سيقوم|ستقوم"
  + "|سوف|(?:ان|أن)(?:\\s+(?:ي|ت)قوم)?)(?:\\s+ب(?=\\s))?\\s+", "u");
const DECISION = /^(?:decision|decided|agreed|قرار|تقرر)\s*[:\-–]\s*/iu;
const WE_AGREED = /^(?:we\s+agreed|it\s+was\s+decided)\b\s*(?:that\s+)?/i;
const OPEN_COLON =
  /^(?:open\s+point|open|question|tbc|مفتوح|سؤال)\s*[:\-–]\s*/iu;
const OPEN_START = /^(?:to\s+discuss|next\s+time|tbc)(?![\p{L}\p{N}])/iu;

/** Rules 1 and 2: who owns the rest of the line, by which rule. */
function ownerOf(rest: string): { text: string; rule: string } | null {
  const pairs: [RegExp, string][] = [[COLON, "task-line"],
    [MODAL, "task-modal"], [AR_MODAL, "task-ar"]];
  for (const [re, rule] of pairs) {
    const m = re.exec(rest);
    if (m && rest.length > m[0].length) {
      return { text: rest.slice(m[0].length), rule };
    }
  }
  return null;
}

function findTask(line: string, names: NameEntry[]): Found | null {
  const stripped = line.replace(TASK_PREFIX, "");
  const todo = stripped.replace(TODO_PREFIX, "");
  const body = todo.length < stripped.length ? todo : stripped;
  const who = startsWithName(body, names);
  if (who) {
    const r = ownerOf(who.rest);
    return r ? { owner: who.id, ...r } : null;
  }
  if (todo.length < stripped.length && todo.trim()) {
    return { owner: null, text: todo, rule: "task-todo" };
  }
  return null;
}

function taskOf(id: number, f: Found,
  today: string): AssistTask | null {
  const due = findDue(f.text, today);
  const text = due ? f.text.slice(0, due.start) + " "
    + f.text.slice(due.end) : f.text;
  const title = cleanTitle(text);
  if (!title) return null;
  return { id: `p${id}`, ownerId: f.owner, title, due: due?.iso ?? null,
    rule: f.rule };
}

/** Rules 4 and 5, in that order. */
function classify(line: string): Hit | null {
  const d = line.replace(DECISION, "").replace(WE_AGREED, "");
  if (d.length < line.length && d.trim()) {
    return { kind: "decision", text: capital(d.trim()) };
  }
  const o = line.replace(OPEN_COLON, "");
  if (o.length < line.length && o.trim()) {
    return { kind: "open", text: capital(o.trim()) };
  }
  if (OPEN_START.test(line) || /[?؟]$/.test(line)) {
    return { kind: "open", text: capital(line) };
  }
  return null;
}

const cut = (s: string): string => s.slice(0, MAX_LINE);

/** Read the notes and propose a summary, decisions, open points and
 * tasks. Throws on a `today` that is not an ISO day. */
export function assist(input: AssistInput): AssistResult {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.today)) {
    throw new Error(`assist: today must be an ISO day, got ${input.today}`);
  }
  const names = nameEntries(input.people);
  const out: AssistResult = { summary: [], decisions: [], open: [],
    tasks: [] };
  const rest: string[] = [];
  let first: string | null = null;
  stripControl(input.notes.slice(0, MAX_NOTES)).split(/\r\n|\r|\n/)
    .forEach((raw, i) => {
      const line = tidy(raw);
      if (line.length < 3) return;
      first ??= line;
      const found = out.tasks.length < MAX_TASKS
        ? findTask(line, names) : null;
      const task = found ? taskOf(i + 1, found, input.today) : null;
      if (task) return void out.tasks.push(task);
      const hit = classify(line);
      if (!hit) return void rest.push(cut(line));
      (hit.kind === "decision" ? out.decisions : out.open).push(hit.text);
    });
  out.summary = rest.length ? rest.slice(0, 3) : first ? [cut(first)] : [];
  return out;
}
