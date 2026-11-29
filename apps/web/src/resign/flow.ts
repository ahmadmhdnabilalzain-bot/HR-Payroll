/**
 * The resignation state machine, with no screen and no company data in
 * it: the chain a request follows, the marks made on it, and what those
 * marks mean. Marks are append only (a withdrawal or a decline is a
 * mark, an undo takes the last mark off), so the history keeps every
 * step. Used by the reducer (state.ts) and by every screen.
 */

/** Who the step is held by: the line manager, HR, or the General
 * manager (who steps in when the chain would repeat a person). */
export type StepRole = "line-manager" | "hr" | "gm";

/** "sign-off" is a manager's decision; "accept" is the last step that
 * puts the resignation on record. */
export type StepVerb = "sign-off" | "accept";

export interface Step {
  order: number;
  personId: string;
  role: StepRole;
  verb: StepVerb;
}

export type Verdict = "signed" | "declined" | "withdrawn";

export interface ResignMark {
  seq: number;
  /** The resignation id, or the id of an ending HR recorded. */
  target: string;
  /** The step decided; 0 for a withdrawal (the person's own). */
  order: number;
  verdict: Verdict;
  by: string;
  on: string;
  comment: string;
}

export type Phase = "waiting" | "accepted" | "declined" | "withdrawn";

export interface Progress {
  phase: Phase;
  /** The step waiting now, or null when nothing waits. */
  current: Step | null;
  /** The signed marks, in step order. */
  signed: ResignMark[];
  /** Every mark on the target, oldest first. */
  marks: ResignMark[];
  last: ResignMark | null;
}

/**
 * The chain for a person leaving. The line manager signs off first and
 * the HR manager accepts last. Where one person would hold both (the
 * person reports to HR) the steps merge into one acceptance; the HR
 * manager's own resignation is accepted by the General manager, and the
 * General manager's by HR. Nobody decides on their own resignation.
 */
export function chainOf(p: { employeeId: string; managerId: string;
  hrId: string; gmId: string }): Step[] {
  const finalId = p.employeeId === p.hrId ? p.gmId : p.hrId;
  const finalRole: StepRole = finalId === p.gmId ? "gm" : "hr";
  const steps: Step[] = [];
  const mgr = p.managerId;
  if (mgr !== p.employeeId && mgr !== finalId) {
    steps.push({ order: 1, personId: mgr, role: mgr === p.gmId ? "gm"
      : "line-manager", verb: "sign-off" });
  }
  steps.push({ order: steps.length + 1, personId: finalId, role: finalRole,
    verb: "accept" });
  return steps;
}

/** What HR recorded goes to the General manager, who signs it off. */
export function endingChain(gmId: string): Step[] {
  return [{ order: 1, personId: gmId, role: "gm", verb: "sign-off" }];
}

/** Where a target stands, from its chain and its marks. */
export function progressOf(chain: readonly Step[],
  all: readonly ResignMark[], target: string): Progress {
  const marks = all.filter((m) => m.target === target)
    .sort((a, b) => a.seq - b.seq);
  const last = marks[marks.length - 1] ?? null;
  const signed = marks.filter((m) => m.verdict === "signed")
    .sort((a, b) => a.order - b.order);
  const current = chain.find((c) => !signed.some((m) => m.order ===
    c.order)) ?? null;
  const base = { signed, marks, last };
  if (marks.some((m) => m.verdict === "withdrawn")) {
    return { ...base, phase: "withdrawn", current: null };
  }
  if (marks.some((m) => m.verdict === "declined")) {
    return { ...base, phase: "declined", current: null };
  }
  return current === null ? { ...base, phase: "accepted", current: null }
    : { ...base, phase: "waiting", current };
}

/** May the person withdraw: nobody has decided yet. */
export function canWithdraw(p: Progress): boolean {
  return p.phase === "waiting" && p.signed.length === 0;
}

/**
 * Is this mark allowed? A decision is the person at the waiting step
 * and nobody else; a withdrawal is the person leaving, before any
 * decision. Nothing is added once the request is closed.
 */
export function markAllowed(r: { employeeId: string;
  chain: readonly Step[] }, all: readonly ResignMark[], target: string,
m: Pick<ResignMark, "order" | "verdict" | "by">): boolean {
  const p = progressOf(r.chain, all, target);
  if (p.phase !== "waiting") return false;
  if (m.verdict === "withdrawn") {
    return m.by === r.employeeId && canWithdraw(p);
  }
  return p.current !== null && p.current.personId === m.by &&
    p.current.order === m.order;
}

/** The decision words of the app: never "approved". */
export function verbWord(v: StepVerb): { yes: string; no: string } {
  return v === "accept" ? { yes: "Accept", no: "Decline" }
    : { yes: "Sign off", no: "Decline" };
}
