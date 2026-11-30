import type { JobPost } from "../demo/recruiting-state";

/**
 * The job boards a requisition can be posted to. A board is a small
 * description (who it is, what kind) plus the rule that turns the job
 * post into a listing, or says why it cannot. Only the Demo board
 * exists: it is simulated, nothing is sent outside the demo, and no
 * real third-party board is named or connected. A real board would be a
 * second entry here with its own `build`.
 */
export type FailCode = "no-title" | "no-summary" | "no-duties" |
  "no-closing" | "past-closing";

export type BuildResult =
  | { ok: true; lines: number }
  | { ok: false; reason: FailCode };

export interface Board {
  id: string;
  name: { en: string; ar: string };
  /** "demo": simulated. Nothing leaves the demo. */
  kind: "demo";
  /** How a posting is built from the requisition's job post. */
  build(post: JobPost, today: string): BuildResult;
}

/** The Demo board refuses a post that a reader could not act on. */
export const DEMO_BOARD: Board = {
  id: "demo-board",
  name: { en: "Demo board", ar: "لوحة العرض التجريبية" },
  kind: "demo",
  build(post, today) {
    if (post.title.trim() === "") return { ok: false, reason: "no-title" };
    if (post.summary.trim().length < 20) {
      return { ok: false, reason: "no-summary" };
    }
    if (post.duties.length === 0) return { ok: false, reason: "no-duties" };
    if (post.closing === "") return { ok: false, reason: "no-closing" };
    if (post.closing < today) return { ok: false, reason: "past-closing" };
    return { ok: true, lines: 1 + post.duties.length +
      post.mustHave.length + post.niceToHave.length };
  },
};

export const BOARDS: readonly Board[] = [DEMO_BOARD];

export const boardById = (id: string): Board | undefined =>
  BOARDS.find((b) => b.id === id);
