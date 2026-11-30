import { fils } from "@payroll/engine";
import { reduceRec, type RecAction } from "../demo/recruiting-state";
import type { DemoState, Role } from "../demo/state";
import type { FailCode } from "./boards";

/**
 * Job postings, the career page and the pool match: what was done in
 * the demo, one append-only log in one slice. Views are folded from it
 * (log.ts). An application from the career page is also a candidate on
 * the requisition's pipeline: the reducer hands it to the recruiting
 * reducer, so the candidate is the same record HR already works with.
 */
export type Outcome = { ok: true } | { ok: false; reason: FailCode };

export type PostOp =
  | { kind: "post"; reqKey: string; boardId: string; repost: boolean;
    outcome: Outcome }
  | { kind: "close"; reqKey: string; boardId: string }
  | { kind: "invite"; reqKey: string; source: "pool" | "alumni";
    personId: string }
  | { kind: "apply"; reqKey: string; name: string; email: string;
    phone: string; note: string; cv: string };

export interface PostEntry { seq: number; op: PostOp; by: string;
  role: Role; on: string }

export interface PostSlice { postLog: PostEntry[]; nextPost: number }

export type PostAction = { type: "postings"; op: PostOp; by: string;
  role: Role; on: string };

export const POST_INITIAL: PostSlice = { postLog: [], nextPost: 1 };

/** The source word a career page candidate carries. */
export const SOURCE = "Career page";

type Apply = Extract<PostOp, { kind: "apply" }>;

/** The applicant becomes a candidate (and a note with the pasted CV). */
function applied(s: DemoState, a: PostAction, o: Apply): DemoState {
  const add: RecAction = { type: "rec", by: a.by, role: a.role, on: a.on,
    op: { kind: "cand-add", reqKey: o.reqKey, name: o.name,
      nationality: "OT", email: o.email, phone: o.phone, source: SOURCE,
      cvFile: o.cv === "" ? "" : "CV pasted as text", expectation: fils(0n),
      note: o.note, referrerId: null } };
  const id = `rcand-${s.nextRec}`;
  const once = reduceRec(s, add);
  if (o.cv === "") return once;
  return reduceRec(once, { ...add, op: { kind: "cand-note", candId: id,
    text: `CV text: ${o.cv}` } });
}

export function reducePost(s: DemoState, a: PostAction): DemoState {
  const next = a.op.kind === "apply" ? applied(s, a, a.op) : s;
  const entry: PostEntry = { seq: s.nextPost, op: a.op, by: a.by,
    role: a.role, on: a.on };
  return { ...next, postLog: [...s.postLog, entry],
    nextPost: s.nextPost + 1 };
}
