/**
 * Polls: one question, sent to a chosen group, one vote per person. Plain
 * data only; rules in polls/model.ts, state in polls/state.ts.
 */
export type PollKind = "single" | "multi";

/** Who is asked: the company, one department, or a named list of people. */
export type PollAudience =
  | { kind: "company" }
  | { kind: "department"; departmentId: string }
  | { kind: "list"; ids: string[] };

/** Who may see the results besides HR and the General manager. */
export type PollShare = "author" | "voters";

export interface Poll {
  id: string;
  question: string;
  options: string[];
  kind: PollKind;
  audience: PollAudience;
  /** Anonymous: a vote is stored without the voter's name. */
  anonymous: boolean;
  /** Results stay hidden until this many people have voted (never < 5). */
  minGroup: number;
  /** ISO dates on the demo's clock. */
  opensOn: string;
  closesOn: string;
  /** HR closed it before its close date. */
  closedNow: boolean;
  status: "draft" | "published";
  shareWith: PollShare;
  createdBy: string;
}

export type PollPhase = "draft" | "scheduled" | "open" | "closed";

/** One vote. `by` is left out of an anonymous poll's votes. */
export interface PollVote {
  by?: string;
  choice: string[];
}

export interface PollsData {
  defs: Record<string, Poll>;
  /** Who has voted, sorted ids (one vote per person). */
  voted: Record<string, string[]>;
  /** Votes in a fixed order of content, not of time. */
  votes: Record<string, PollVote[]>;
  /** Counter for new ids, made in the reducer. */
  next: number;
}

export const POLLS_INITIAL: PollsData = { defs: {}, voted: {}, votes: {},
  next: 1 };
