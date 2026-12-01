import {
  adjustEnvelope, fils, poolSplit, poolWeight, type Fils, type PoolGroup,
  type PoolPerson, type PoolRule,
} from "@payroll/engine";
import { parseAmountInput } from "../../i18n/amount-input";
import { tenantConfig } from "../../tenant/tenant";
import { isOffice, type DeskCtx } from "../ctx";
import { BONUS_POOL } from "../data";
import { entriesOf, type DeskEntry, type DeskSlice } from "../log";
import { IDEA } from "./id";
import { type BasicOf, signerOf } from "./model";
import { ratingOf } from "./ratings";
import { featureOn } from "../../feature-switch/mirror";

/**
 * Bonus pool drafts: one pool per period, split over envelopes (a
 * department or a grade) by a rule, then over the people in each
 * envelope. A manager may adjust an envelope, but only so that its total
 * stays the envelope. A draft goes to sign-off like the other drafts
 * here, and a signed-off pool is handed to the bonus run as inputs
 * (`handOver`). Nothing in this file pays anyone or makes a payment
 * record. Shown only when the company setting is on.
 */

export const POOL_RULES: readonly PoolRule[] = ["equal", "rating", "salary"];
export const POOL_GROUPS: readonly PoolGroup[] = ["department", "grade"];
/** The periods a pool is for. Each has its words in ./words.ts. */
export const POOL_PERIODS: readonly string[] = [BONUS_POOL.id,
  "pool-mid-2026"];

/** The company setting: `modules["desk-bonus"].settings.poolDrafts`.
 * Off unless a tenant turns it on. */
export const POOL_SETTING = "poolDrafts";

/** Whether this company has the pool drafts on. Off by default. */
export const poolDraftsOn = (): boolean =>
  tenantConfig().modules[IDEA]?.settings[POOL_SETTING] === true &&
  featureOn("bonus-pool");

/** An AED amount a person typed, exact (no float): "1234.5" is 123450
 * fils. Blank reads as zero, as the field always did. A minus sign is
 * kept, so the caller can refuse it. Null when it is not an amount. */
export function typedFils(text: string): Fils | null {
  const t = text.trim();
  if (t === "") return fils(0n);
  const neg = t.startsWith("-");
  try {
    const f = parseAmountInput(neg ? t.slice(1) : t);
    return neg ? fils(-f) : f;
  } catch {
    return null;
  }
}

/** A pool typed in AED: above nothing, at most 100 million AED. */
export function poolAmount(text: string): Fils | null {
  const f = typedFils(text);
  return f !== null && f > 0n && f <= 10_000_000_000n ? f : null;
}

/** Fils as the text an amount input shows, exact: 123450 is "1234.50". */
export function filsInput(f: bigint): string {
  return `${f / 100n}.${String(f % 100n).padStart(2, "0")}`;
}

export type PoolState = "draft" | "sent" | "signed" | "declined";

export interface PoolLine {
  employeeId: string;
  name: string;
  group: string;
  rating: number | null;
  basic: bigint | null;
  weight: bigint;
  amount: Fils;
  adjusted: boolean;
}

export interface PoolEnvelope {
  group: string;
  amount: Fils;
  people: number;
  weight: bigint;
  totalWeight: bigint;
  adjusted: boolean;
}

export interface PoolDraft {
  ref: string;
  name: string;
  period: string;
  by: PoolGroup;
  rule: PoolRule;
  pool: Fils;
  makerId: string;
  madeOn: string;
  state: PoolState;
  sentTaskId: string | null;
  deciderId: string | null;
  decidedOn: string | null;
  envelopes: PoolEnvelope[];
  lines: PoolLine[];
  totalWeight: bigint;
}

/** The group a person is in under a split by department or by grade. */
export const groupOf = (by: PoolGroup, p: { departmentId: string;
  grade: number }): string => by === "department" ? p.departmentId
  : String(p.grade);

const asRule = (v: unknown): PoolRule | null =>
  POOL_RULES.find((r) => r === v) ?? null;
const asGroup = (v: unknown): PoolGroup | null =>
  POOL_GROUPS.find((g) => g === v) ?? null;

/** The amounts a manager saved for one envelope, read from the log. */
function amountsOf(e: DeskEntry): Record<string, bigint> | null {
  try {
    const raw = JSON.parse(String(e.data["amounts"] ?? "{}")) as
      Record<string, unknown>;
    return Object.fromEntries(Object.entries(raw).map(([k, v]) =>
      [k, BigInt(Math.round(Number(v)))]));
  } catch {
    return null;
  }
}

/** The pool drafts, newest first, each with its split and any envelope
 * a manager adjusted. An adjustment that would break its envelope is
 * left out, so the split never adds to more or less than the envelope.
 * A decision counts only from the signer, after the draft was sent. */
export function poolDraftsOf(c: DeskCtx, s: DeskSlice, basicOf: BasicOf)
  : PoolDraft[] {
  const gone = new Set(entriesOf(s, IDEA, "bonus-pool-discard")
    .map((e) => e.ref));
  const last = (kind: string, ref: string): DeskEntry | undefined =>
    entriesOf(s, IDEA, kind).filter((e) => e.ref === ref).at(-1);
  return entriesOf(s, IDEA, "bonus-pool").filter((e) =>
    !gone.has(e.ref)).flatMap((e): PoolDraft[] => {
    const rule = asRule(e.data["rule"]);
    const by = asGroup(e.data["by"]);
    const pool = Math.round(Number(e.data["pool"]));
    if (rule === null || by === null || !(pool > 0)) return [];
    const period = POOL_PERIODS.find((x) => x === e.data["period"]) ??
      POOL_PERIODS[0]!;
    const people: PoolPerson[] = [];
    const meta = new Map<string, { rating: number | null;
      basic: bigint | null; name: string }>();
    for (const p of c.staff) {
      if (p.status === "joining") continue;
      const rating = ratingOf(p.id);
      const basic = basicOf(p.id);
      meta.set(p.id, { rating, basic, name: p.name.en });
      people.push({ id: p.id, group: groupOf(by, p),
        weight: poolWeight(rule, { rating, basic }) });
    }
    const split = poolSplit({ pool: BigInt(pool), people });
    const totalWeight = people.reduce((n, p) => n + p.weight, 0n);
    const adjusted = new Set<string>();
    const byGroup = new Map<string, bigint>(split.shares.map((x) =>
      [x.employeeId, BigInt(x.amount)]));
    const members = (g: string) => split.shares.filter((x) => x.group === g)
      .map((x) => x.employeeId);
    const overrides = new Map<string, Record<string, bigint>>();
    for (const env of split.envelopes) {
      const edit = entriesOf(s, IDEA, "bonus-pool-adjust").filter((x) =>
        x.ref === e.ref && x.note === env.group).at(-1);
      const changes = edit === undefined ? null : amountsOf(edit);
      if (changes === null) continue;
      const ids = members(env.group);
      const current = Object.fromEntries(ids.map((id) =>
        [id, byGroup.get(id) ?? 0n]));
      const r = adjustEnvelope({ envelope: BigInt(env.envelope),
        members: ids, current, changes });
      if (!r.ok) continue;
      overrides.set(env.group, Object.fromEntries(Object.entries(r.amounts)
        .map(([k, v]) => [k, BigInt(v)])));
      adjusted.add(env.group);
    }
    const amountOf = (id: string, group: string): bigint =>
      overrides.get(group)?.[id] ?? byGroup.get(id) ?? 0n;
    const sent = last("bonus-pool-send", e.ref);
    const decide = (kind: string): DeskEntry | undefined => {
      const x = last(kind, e.ref);
      return x !== undefined && sent !== undefined && x.seq > sent.seq &&
        x.by === signerOf(c, e.by) ? x : undefined;
    };
    const yes = decide("bonus-pool-signoff");
    const no = decide("bonus-pool-decline");
    const verdict = yes !== undefined && (no === undefined ||
      yes.seq > no.seq) ? yes : no;
    const lines: PoolLine[] = split.shares.map((x) => {
      const m = meta.get(x.employeeId)!;
      return { employeeId: x.employeeId, name: m.name, group: x.group,
        rating: m.rating, basic: m.basic, weight: x.weight,
        amount: fils(amountOf(x.employeeId, x.group)),
        adjusted: overrides.has(x.group) };
    });
    const envelopes: PoolEnvelope[] = split.envelopes.map((x) => ({
      group: x.group, amount: x.envelope, people: x.people,
      weight: x.weight, totalWeight, adjusted: adjusted.has(x.group) }));
    return [{ ref: e.ref, name: e.note,
      period, by, rule, pool: fils(BigInt(pool)), makerId: e.by,
      madeOn: e.on,
      state: verdict === undefined ? (sent === undefined ? "draft"
        : "sent") : verdict === yes ? "signed" : "declined",
      sentTaskId: sent === undefined ? null : String(sent.data["taskId"]),
      deciderId: verdict?.by ?? null, decidedOn: verdict?.on ?? null,
      envelopes, lines, totalWeight }];
  }).reverse();
}

/** May this viewer sign this pool draft off or decline it, now? */
export const poolMaySign = (c: DeskCtx, d: PoolDraft): boolean =>
  d.state === "sent" && !c.viewer.readOnly &&
  c.viewer.me === signerOf(c, d.makerId);

/** May this viewer change a draft's envelopes? Office viewers only, and
 * only before it is sent. */
export const poolMayAdjust = (c: DeskCtx, d: PoolDraft): boolean =>
  d.state === "draft" && !c.viewer.readOnly && isOffice(c.viewer);

/** What the bonus run takes from a signed-off pool. Inputs only: the
 * run pays from them, and nothing here or in the handover pays anyone. */
export interface BonusRunInputs {
  source: "bonus-pool-draft";
  ref: string;
  period: string;
  pool: Fils;
  lines: { employeeId: string; amount: Fils }[];
  signedOffBy: string;
  signedOffOn: string;
}

/** The inputs for a signed-off pool, or null for any other state. */
export function handoffOf(d: PoolDraft): BonusRunInputs | null {
  if (d.state !== "signed" || d.deciderId === null || d.decidedOn === null)
    return null;
  return { source: "bonus-pool-draft", ref: d.ref, period: d.period,
    pool: d.pool, lines: d.lines.map((x) => ({ employeeId: x.employeeId,
      amount: x.amount })), signedOffBy: d.deciderId,
    signedOffOn: d.decidedOn };
}

/** Hand a signed-off pool to the bonus run. Throws for a draft, a pool
 * waiting for sign-off, or a declined one. */
export function handOver(d: PoolDraft): BonusRunInputs {
  const x = handoffOf(d);
  if (x === null) throw new Error("Only a signed-off pool can be handed " +
    "to the bonus run.");
  return x;
}
