import type { Role } from "../demo/state";

/**
 * Custom hiring stages, pure. A stage set belongs to one job (the role's
 * job-description template, keyed by its jobKey). Every change is a log
 * entry with who, their role and the demo's date; the sets and the
 * candidates' custom stages are folded from the log, never stored apart.
 * A refused change is `null` here, so the reducer returns the same state.
 */

/** A name in both languages. */
export interface Pair { en: string; ar: string }

export const DECIDERS = ["hr", "hiring manager", "general manager"] as const;
export type Decider = (typeof DECIDERS)[number];

export interface Stage {
  id: string;
  label: Pair;
  owner: string;
  decider: Decider;
  /** Competency ids of the role (d.recruiting.competencies). */
  scorecard: string[];
}

export type StageOp =
  | { k: "start"; seed: Stage[] }
  | { k: "add"; label: Pair; owner: string; decider: Decider }
  | { k: "rename"; id: string; label: Pair }
  | { k: "owner"; id: string; owner: string; decider: Decider }
  | { k: "scorecard"; id: string; scorecard: string[] }
  | { k: "move"; id: string; name: string; dir: -1 | 1 }
  | { k: "remove"; id: string; name: string; inUse: number }
  | { k: "place"; candId: string; to: string };

export interface StageEntry {
  id: number;
  key: string;
  op: StageOp;
  by: string;
  role: Role;
  on: string;
  undone: boolean;
}

export const MAX_STAGES = 12;
export const MAX_NAME = 40;
export const MAX_OWNER = 80;

export type NameWhy = "blank" | "long" | "dup";

const norm = (x: string): string => x.trim().toLowerCase()
  .replace(/\s+/g, " ");

/** Why a name cannot be used in this set, or null. The same name in
 * English or Arabic counts as a duplicate. */
export function nameWhy(stages: readonly Stage[], label: Pair,
  exceptId: string | null): NameWhy | null {
  const en = label.en.trim();
  const ar = label.ar.trim();
  if (en === "" || ar === "") return "blank";
  if (en.length > MAX_NAME || ar.length > MAX_NAME) return "long";
  const mine = [norm(en), norm(ar)];
  const taken = stages.some((x) => x.id !== exceptId &&
    [norm(x.label.en), norm(x.label.ar)].some((v) => mine.includes(v)));
  return taken ? "dup" : null;
}

const trimPair = (p: Pair): Pair => ({ en: p.en.trim(), ar: p.ar.trim() });
const okOwner = (o: string): boolean => o.trim().length <= MAX_OWNER;

/** The set after one operation, or null when the operation is refused.
 * `seq` is the log entry's number (a new stage's id comes from it). */
export function applyOp(cur: readonly Stage[] | undefined, op: StageOp,
  seq: number): Stage[] | null {
  if (op.k === "place") return null;
  if (op.k === "start") {
    if (cur !== undefined) return null;
    if (op.seed.length === 0 || op.seed.length > MAX_STAGES) return null;
    return op.seed.map((x) => ({ ...x, label: trimPair(x.label) }));
  }
  if (cur === undefined) return null;
  const i = cur.findIndex((x) => x.id === ("id" in op ? op.id : ""));
  switch (op.k) {
    case "add": {
      if (cur.length >= MAX_STAGES || !okOwner(op.owner)) return null;
      if (nameWhy(cur, op.label, null) !== null) return null;
      return [...cur, { id: `custom-${seq}`, label: trimPair(op.label),
        owner: op.owner.trim(), decider: op.decider, scorecard: [] }];
    }
    case "rename": {
      if (i < 0 || nameWhy(cur, op.label, op.id) !== null) return null;
      return cur.map((x, j) => j === i ? { ...x,
        label: trimPair(op.label) } : x);
    }
    case "owner": {
      if (i < 0 || !okOwner(op.owner)) return null;
      return cur.map((x, j) => j === i ? { ...x, owner: op.owner.trim(),
        decider: op.decider } : x);
    }
    case "scorecard": {
      if (i < 0) return null;
      const scorecard = Array.from(new Set(op.scorecard));
      return cur.map((x, j) => j === i ? { ...x, scorecard } : x);
    }
    case "move": {
      const j = i + op.dir;
      if (i < 0 || (op.dir !== -1 && op.dir !== 1) || j < 0 ||
        j >= cur.length) return null;
      const next = [...cur];
      [next[i], next[j]] = [cur[j]!, cur[i]!];
      return next;
    }
    case "remove": {
      if (i < 0 || cur.length <= 1 || op.inUse > 0) return null;
      return cur.filter((_, j) => j !== i);
    }
  }
}

/** The stage sets as the live log makes them now. */
export function setsOf(log: readonly StageEntry[]): Record<string, Stage[]> {
  const out: Record<string, Stage[]> = {};
  for (const e of log) {
    if (e.undone || e.op.k === "place") continue;
    const next = applyOp(out[e.key], e.op, e.id);
    if (next !== null) out[e.key] = next;
  }
  return out;
}

/** Each candidate's custom stage, from the live placements. */
export function placesOf(log: readonly StageEntry[]): Map<string, string> {
  const m = new Map<string, string>();
  for (const e of log) {
    if (!e.undone && e.op.k === "place") m.set(e.op.candId, e.op.to);
  }
  return m;
}

/** The custom stage a candidate sits in, or null (closed, or none). A
 * candidate with no placement sits in the stage that has their default
 * stage's id, when the set has one. */
export function stageOf(c: { id: string; stageNow: string },
  places: ReadonlyMap<string, string>, stages: readonly Stage[])
  : string | null {
  if (c.stageNow === "rejected" || c.stageNow === "withdrawn") return null;
  const to = places.get(c.id) ?? c.stageNow;
  return stages.some((x) => x.id === to) ? to : null;
}

/** An undo is for the latest live change of its kind: a placement for
 * the same candidate, or a set change with nothing after it for the
 * same job (a later placement or set change would stop making sense). */
export function canUndo(e: StageEntry, log: readonly StageEntry[]): boolean {
  if (e.undone) return false;
  const later = log.filter((x) => !x.undone && x.id > e.id);
  if (e.op.k === "place") {
    const cand = e.op.candId;
    return !later.some((x) => x.op.k === "place" &&
      x.op.candId === cand);
  }
  return !later.some((x) => x.key === e.key);
}
