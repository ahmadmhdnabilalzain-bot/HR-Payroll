import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { postOf } from "../recruiting/log";
import { reqViews, type ReqView } from "../recruiting/reqs";
import { BOARDS, boardById, type BuildResult, type FailCode }
  from "./boards";
import type { PostEntry } from "./state";

/**
 * The posting records, folded from the log. One record for every open
 * requisition and every board; with no step yet it is a draft.
 */
export type PostStatus = "draft" | "posted" | "closed" | "failed";

export interface PostingView {
  reqKey: string;
  boardId: string;
  status: PostStatus;
  reason: FailCode | null;
  /** The board's reference for a live posting, from its log number. */
  ref: string | null;
  /** The date of the latest step. */
  on: string | null;
  /** How many times it was posted (a repost is a second post). */
  posts: number;
}

type Posty = Extract<PostEntry["op"], { kind: "post" | "close" }>;
const isPosty = (e: PostEntry): e is PostEntry & { op: Posty } =>
  e.op.kind === "post" || e.op.kind === "close";

export function postingOf(log: readonly PostEntry[], reqKey: string,
  boardId: string): PostingView {
  const mine = log.filter(isPosty).filter((e) =>
    e.op.reqKey === reqKey && e.op.boardId === boardId);
  const last = mine.at(-1);
  const posts = mine.filter((e) => e.op.kind === "post").length;
  const base = { reqKey, boardId, posts };
  if (last === undefined) return { ...base, status: "draft",
    reason: null, ref: null, on: null };
  const o = last.op;
  if (o.kind === "close") return { ...base, status: "closed", reason: null,
    ref: null, on: last.on };
  if (o.outcome.ok) return { ...base, status: "posted", reason: null,
    ref: `DB-${String(last.seq).padStart(4, "0")}`, on: last.on };
  return { ...base, status: "failed", reason: o.outcome.reason, ref: null,
    on: last.on };
}

/** The requisitions a posting can be made for: the open ones. */
export const openReqs = (d: DemoData, s: DemoState): ReqView[] =>
  reqViews(d, s).filter((r) => r.status === "open");

export const postingViews = (d: DemoData, s: DemoState): PostingView[] =>
  openReqs(d, s).flatMap((r) => BOARDS.map((b) =>
    postingOf(s.postLog, r.key, b.id)));

/** What the board would make of the requisition's job post right now. */
export function tryBuild(d: DemoData, s: DemoState, r: ReqView,
  boardId: string): BuildResult {
  const board = boardById(boardId);
  if (board === undefined) return { ok: false, reason: "no-title" };
  return board.build(postOf(d, s, r).post, d.hiring.asOf);
}

export const invitedOn = (s: Pick<DemoState, "postLog">, reqKey: string,
  source: "pool" | "alumni", personId: string): string | null =>
  s.postLog.find((e) => e.op.kind === "invite" && e.op.reqKey === reqKey &&
    e.op.source === source && e.op.personId === personId)?.on ?? null;
