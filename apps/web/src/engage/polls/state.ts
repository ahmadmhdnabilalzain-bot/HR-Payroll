import { choiceValid, pollPhase } from "./model";
import type { Poll, PollsData, PollVote } from "./types";

/**
 * The reducer for polls. Every refusal returns the same state (nothing
 * changes). The screens check first and say why, so a refusal here is a
 * last guard, not the message the reader sees.
 */
export type PollAction =
  | { type: "poll-save"; op: "save" | "publish" | "close"; def: Poll;
    today: string }
  | { type: "poll-vote"; pollId: string; by: string; choice: string[];
    today: string };

export interface PollsSlice {
  xpolls: PollsData;
}

export function reducePoll<S extends PollsSlice>(s: S, a: PollAction): S {
  const d = s.xpolls;
  if (a.type === "poll-save") {
    const fresh = a.def.id === `pl-new-${String(d.next)}` &&
      d.defs[a.def.id] === undefined;
    return { ...s, xpolls: { ...d, next: d.next + (fresh ? 1 : 0),
      defs: { ...d.defs, [a.def.id]: a.def } } };
  }
  const p = d.defs[a.pollId];
  if (p === undefined || p.status !== "published") return s;
  if (pollPhase(p, a.today) !== "open") return s;
  const was = d.voted[a.pollId] ?? [];
  if (was.includes(a.by) || !choiceValid(p, a.choice)) return s;
  const vote: PollVote = p.anonymous ? { choice: [...a.choice].sort() }
    : { by: a.by, choice: [...a.choice].sort() };
  return { ...s, xpolls: { ...d,
    voted: { ...d.voted, [a.pollId]: [...was, a.by].sort() },
    votes: { ...d.votes, [a.pollId]: [...(d.votes[a.pollId] ?? []), vote]
      .sort((x, y) => JSON.stringify(x.choice).localeCompare(
        JSON.stringify(y.choice))) } } };
}
