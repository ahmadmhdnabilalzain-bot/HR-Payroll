import type { ProposedTask } from "./model";

/**
 * The Meeting assistant's rules (LEDGER 24dc): plain, written rules,
 * no outside AI call. The same notes always give the same result. The
 * rules are listed in rules.ts and shown to the user as "Rules used".
 * (Stub: replaced by the assistant work.)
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

export function assist(_i: AssistInput): AssistResult {
  return { summary: [], decisions: [], open: [], tasks: [] };
}
