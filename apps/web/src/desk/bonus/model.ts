import { fils, type Fils } from "@payroll/engine";
import { isDeclineReason } from "../../demo/decline-reason";
import { isOffice, type DeskCtx, type Viewer } from "../ctx";
import { BONUS_POOL } from "../data";
import { entriesOf, type DeskEntry, type DeskSlice } from "../log";
import { IDEA } from "./id";

export { IDEA };

/** Pay is shown, so HR and the General manager only. */
export const mayOpen = (v: Viewer): boolean => !v.readOnly && isOffice(v);

export type Rule = "equal" | "basic";
export const RULE_WORD: Record<Rule, string> = {
  equal: "The same for everyone", basic: "In proportion to basic pay" };

export type BranchState = "draft" | "sent" | "signed" | "declined";

export interface Share {
  employeeId: string;
  name: string;
  department: string;
  amount: Fils;
}

export interface DeptShare { department: string; people: number;
  total: Fils }

export interface Branch {
  /** "b" and the number of the log entry that saved it. */
  ref: string;
  name: string;
  rule: Rule;
  /** People on probation are in the split. */
  probation: boolean;
  pool: Fils;
  makerId: string;
  madeOn: string;
  state: BranchState;
  sentTaskId: string | null;
  deciderId: string | null;
  decidedOn: string | null;
  /** The reason a decline was given with, or null. */
  declineReason: string | null;
  shares: Share[];
  byDept: DeptShare[];
  largest: Fils;
  average: Fils;
}

/** What pay figure the split reads: monthly basic, in fils, by person. */
export type BasicOf = (employeeId: string) => bigint | null;

/** The split of a pool over people: exactly the pool, the odd fils to
 * the first (largest weight). A weight of zero gets nothing. */
export function split(pool: bigint, weights: readonly bigint[]): bigint[] {
  const total = weights.reduce((n, w) => n + w, 0n);
  if (total === 0n || weights.length === 0) return weights.map(() => 0n);
  const parts = weights.map((w) => pool * w / total);
  const given = parts.reduce((n, x) => n + x, 0n);
  const top = weights.reduce((best, w, i) => w > weights[best]! ? i : best,
    0);
  parts[top] = parts[top]! + (pool - given);
  return parts;
}

const eligible = (c: DeskCtx, probation: boolean) => c.staff.filter((p) =>
  p.status !== "joining" && (probation || p.status !== "probation"));

/** One draft's split, worked out from the staff list and basic pay. */
export function sharesOf(c: DeskCtx, rule: Rule, probation: boolean,
  pool: Fils, basicOf: BasicOf): Share[] {
  const people = eligible(c, probation).sort((a, b) =>
    a.id.localeCompare(b.id));
  const weights = people.map((p) => rule === "equal" ? 1n
    : basicOf(p.id) ?? 0n);
  const parts = split(BigInt(pool), weights);
  return people.map((p, i): Share => ({ employeeId: p.id,
    name: p.name.en, department: p.department.en,
    amount: fils(parts[i]!) }));
}

function summary(shares: readonly Share[]): { byDept: DeptShare[];
  largest: Fils; average: Fils } {
  const by = new Map<string, DeptShare>();
  for (const x of shares) {
    const cur = by.get(x.department) ?? { department: x.department,
      people: 0, total: fils(0n) };
    by.set(x.department, { ...cur, people: cur.people + 1,
      total: fils(BigInt(cur.total) + BigInt(x.amount)) });
  }
  const sum = shares.reduce((n, x) => n + BigInt(x.amount), 0n);
  return { byDept: [...by.values()].sort((a, b) =>
    a.department.localeCompare(b.department)),
  largest: fils(shares.reduce((n, x) => BigInt(x.amount) > n
    ? BigInt(x.amount) : n, 0n)),
  average: fils(shares.length === 0 ? 0n : sum / BigInt(shares.length)) };
}

const asRule = (v: unknown): Rule => v === "basic" ? "basic" : "equal";

/** The drafts, newest first, with where each stands. A decision counts
 * only from the General manager and never from the person who made the
 * draft (maker and signer differ). */
export function branchesOf(c: DeskCtx, s: DeskSlice, basicOf: BasicOf)
  : Branch[] {
  const gone = new Set(entriesOf(s, IDEA, "bonus-discard")
    .map((e) => e.ref));
  const last = (kind: string, ref: string): DeskEntry | undefined =>
    entriesOf(s, IDEA, kind).filter((e) => e.ref === ref).at(-1);
  return entriesOf(s, IDEA, "bonus-draft").filter((e) =>
    !gone.has(e.ref)).map((e): Branch => {
    const rule = asRule(e.data["rule"]);
    const probation = e.data["probation"] !== false;
    const pool = fils(BigInt(Math.round(Number(e.data["pool"]))));
    const sent = last("bonus-send", e.ref);
    // A decline counts only with its reason (decline-reason.ts).
    const decide = (kind: string): DeskEntry | undefined => {
      const x = last(kind, e.ref);
      return x !== undefined && sent !== undefined && x.seq > sent.seq &&
        x.by === signerOf(c, e.by) && (kind !== "bonus-decline" ||
        isDeclineReason(x.note)) ? x : undefined;
    };
    const yes = decide("bonus-signoff");
    const no = decide("bonus-decline");
    const verdict = yes !== undefined && (no === undefined ||
      yes.seq > no.seq) ? yes : no;
    const shares = sharesOf(c, rule, probation, pool, basicOf);
    return { ref: e.ref, name: e.note === "" ? "Draft" : e.note, rule,
      probation, pool, makerId: e.by, madeOn: e.on,
      state: verdict === undefined ? (sent === undefined ? "draft"
        : "sent") : verdict === yes ? "signed" : "declined",
      sentTaskId: sent === undefined ? null : String(sent.data["taskId"]),
      deciderId: verdict?.by ?? null, decidedOn: verdict?.on ?? null,
      declineReason: no !== undefined && verdict === no ? no.note : null,
      shares, ...summary(shares) };
  }).reverse();
}

/** The baseline the drafts are held against: the entered pool shared
 * equally. Never saved; it changes with nothing. */
export function baselineOf(c: DeskCtx, basicOf: BasicOf): Branch {
  const pool = fils(BigInt(BONUS_POOL.amount));
  const shares = sharesOf(c, "equal", true, pool, basicOf);
  return { ref: "baseline", name: "The entered pool, shared equally",
    rule: "equal", probation: true, pool, makerId: "", madeOn: "",
    state: "draft", sentTaskId: null, deciderId: null, decidedOn: null,
    declineReason: null, shares, ...summary(shares) };
}

export const branchOf = (list: readonly Branch[], ref: string)
  : Branch | undefined => list.find((x) => x.ref === ref);

/** Who signs a draft off: the General manager, or HR when the General
 * manager saved it. Never the person who saved it (maker and signer
 * differ). */
export const signerOf = (c: DeskCtx, makerId: string): string => {
  const p = c.d.people.personas();
  return makerId === p.gmId ? p.hrId : p.gmId;
};

/** May this viewer sign this draft off or decline it, now? */
export const maySign = (c: DeskCtx, b: Branch): boolean =>
  b.state === "sent" && !c.viewer.readOnly &&
  c.viewer.me === signerOf(c, b.makerId);

