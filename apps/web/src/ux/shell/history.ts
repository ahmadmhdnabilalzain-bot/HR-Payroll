import type { AuditAddition } from "../../demo/audit-state";
import type { Action, DemoState } from "../../demo/state";

/**
 * The undo history: what this person did in this session, in plain
 * sentences, read from the audit trail (append only; nothing here
 * keeps a record of its own). Each step maps to the undo the page it
 * was made on already has; a step with none says why. Rolling several
 * back is checked step by step first, newest first, and a step the
 * store would refuse is left as it was and said so.
 */
export interface HistoryItem {
  /** Stable for the session: the trail position and the action. */
  key: string;
  index: number;
  sentence: string;
  /** What the store runs to take the step back, or null. */
  undo: Action | null;
  /** Words key of why there is no undo (null when there is one). */
  why: string | null;
  /** A later line already took it back. */
  undone: boolean;
}

type Rows = Pick<DemoState, "decided" | "ibans" | "runFlow" | "readOnly">;

interface Rule {
  /** The line it takes back, or "" when the code is itself an undo. */
  match(e: AuditAddition): boolean;
  /** True for the code of a later line that took it back. */
  taken(code: string): boolean;
  /** False when the store already shows it taken back. */
  live?(e: AuditAddition, s: Rows): boolean;
  inverse(e: AuditAddition, s: Rows): Action | string;
}

const FILE = "why.file";

const is = (...codes: string[]) => (c: string): boolean =>
  codes.includes(c);

/** The pay file, once issued, locks a decision on the run it made. */
function locked(s: Rows, id: string): boolean {
  const file = s.runFlow.file;
  return s.decided[id] !== undefined && file !== null &&
    (file.run ?? id) === id;
}

const rules: readonly Rule[] = [
  { match: (e) => e.subject.kind === "approval" &&
      /[.-](signed-off|declined)$/.test(e.action),
  taken: (c) => /decision-undone$/.test(c),
  live: (e, s) => s.decided[e.subject.id] !== undefined,
  inverse: (e, s) => locked(s, e.subject.id) ? FILE
    : { type: "undecide", id: e.subject.id } },
  { match: (e) => e.action === "pay.iban-saved",
    taken: is("pay.iban-cleared"),
    live: (e, s) => s.ibans[e.subject.id] !== undefined,
    inverse: (e, s) =>
      s.runFlow.file !== null ? FILE
        : { type: "unset-iban", employeeId: e.subject.id } },
  { match: (e) => e.action === "pay.iban-cleared", taken: () => false,
    inverse: () => "why.value" },
  { match: (e) => e.action === "pay.salary-held",
    taken: is("pay.salary-released"), inverse: (e, s) =>
      s.runFlow.file !== null ? FILE
        : { type: "salary-release", employeeId: e.subject.id } },
  { match: (e) => e.action === "time.leave-withdrawn",
    taken: is("time.leave-restored"), inverse: (e) =>
      ({ type: "restore-leave", id: e.subject.id }) },
  { match: (e) => e.action === "time.leave-restored",
    taken: is("time.leave-withdrawn"), inverse: (e) =>
      ({ type: "withdraw-leave", id: e.subject.id }) },
  { match: (e) => e.action === "time.task-mark-done",
    taken: is("time.task-reopen"), inverse: (e) =>
      ({ type: "task-reopen", id: e.subject.id }) },
  { match: (e) => e.action === "people.policy-acknowledged",
    taken: is("people.policy-ack-undone"), inverse: (e) =>
      ({ type: "policy-unack", policyId: e.subject.id, by: e.actorId }) },
  { match: (e) => e.action === "access.review-signed-off",
    taken: is("access.review-sign-off-undone"), inverse: () =>
      ({ type: "access-unsign" }) },
];

/** True when the rule's inverse is a store action, not a reason. */
const isStep = (x: Action | string | null): x is Action =>
  typeof x === "object" && x !== null;

/** A line that is itself an undo is not listed as a step to undo. */
const isInverse = (e: AuditAddition): boolean =>
  /undone$/.test(e.action) || e.action === "setup.batch-rollback";

const takenBy = (r: Rule, e: AuditAddition, later: readonly AuditAddition[],
  s: Rows): boolean => r.live?.(e, s) === false ||
  later.some((x) => x.subject.id === e.subject.id && r.taken(x.action));

/** "Fatima signed off X." -> "You signed off X." */
export function plain(summary: string, name: string, you: string): string {
  return summary.startsWith(`${name} `)
    ? `${you} ${summary.slice(name.length + 1)}` : summary;
}

export const MAX_ITEMS = 25;

/** The person's own lines, newest first, as steps with their undo. */
export function historyOf(added: readonly AuditAddition[], s: Rows,
  me: { id: string; name: string }, you: string): HistoryItem[] {
  const out: HistoryItem[] = [];
  for (let i = added.length - 1; i >= 0 && out.length < MAX_ITEMS; i--) {
    const e = added[i]!;
    if (e.actorId !== me.id || isInverse(e)) continue;
    const rule = rules.find((r) => r.match(e));
    const later = added.slice(i + 1);
    const undone = rule !== undefined && takenBy(rule, e, later, s);
    let res: Action | string | null = null;
    if (rule !== undefined) res = rule.inverse(e, s);
    const base = { key: `${i}:${e.action}:${e.subject.id}`, index: i,
      sentence: plain(e.summary, me.name, you), undone };
    if (isStep(res)) {
      let undo: Action | null = null;
      if (!s.readOnly) undo = res;
      const item: HistoryItem = { ...base, undo,
        why: s.readOnly ? "why.readonly" : null };
      out.push(item);
    } else {
      const item: HistoryItem = { ...base, undo: null,
        why: res ?? "why.noway" };
      out.push(item);
    }
  }
  return out;
}

/** True when the step can be selected for a roll back. */
export const canRoll = (x: HistoryItem): boolean =>
  x.undo !== null && !x.undone;

export interface Plan {
  /** The undos that change something, newest step first. */
  run: Action[];
  /** Steps the store would refuse (left as they were). */
  skipped: number;
}

/**
 * Checks a batch before it runs: each undo is tried on a copy of the
 * state in order, so one the store refuses (a sign-off locked since,
 * a step already changed) is skipped, not half done.
 */
export function planBatch<S>(s: S, items: readonly HistoryItem[],
  picked: ReadonlySet<string>, reduce: (s: S, a: Action) => S): Plan {
  const chosen = items.filter((x) => picked.has(x.key) && canRoll(x))
    .sort((a, b) => b.index - a.index);
  const run: Action[] = [];
  let now = s;
  let skipped = 0;
  for (const x of chosen) {
    const next = reduce(now, x.undo!);
    if (next === now) skipped++;
    else {
      run.push(x.undo!);
      now = next;
    }
  }
  return { run, skipped };
}

/** The one line the batch itself adds to the audit trail. */
export function batchEntry(who: string, actorId: string, on: string,
  n: number): AuditAddition {
  return { action: "setup.batch-rollback", area: "setup", actorId, on,
    subject: { kind: "undo-batch", id: `batch-${on}`,
      label: "Undo history" },
    summary: `${who} rolled back ${n} ${n === 1 ? "step" : "steps"} as ` +
      "a batch from the undo history." };
}

/** How long ago, from milliseconds since it was first seen (or null). */
export function agoOf(ms: number | null): { key: string; n: number } {
  if (ms === null) return { key: "undo.agoEarlier", n: 0 };
  const min = Math.floor(ms / 60000);
  if (min < 1) return { key: "undo.agoNow", n: 0 };
  if (min < 60) return { key: "undo.agoMin", n: min };
  return { key: "undo.agoHour", n: Math.floor(min / 60) };
}
