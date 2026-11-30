import {
  accrualSourceStatuses,
  actuarialMovement,
  AUTO_REVERSE_SOURCES,
  evaluateRule,
  payrollAccrual,
  periodEnd,
  provisionTargets,
  rollProvision,
  ruleInForce,
  scheduleAmount,
  scheduleGroups,
  EngineError,
  type AccrualFlag,
  type AccrualMethod,
  type AccrualPerson,
  type Balance,
  type PayrollAccrualPerson,
  type PostingEventType,
  type PostingGroup,
  type PostingTerm,
  type RuleLineOut,
  type Schedule,
} from "@payroll/engine";
import type { BlockedReasonCode, MonthEndBlocked } from "@payroll/contract";
import { canonicalJson, sha256Hex } from "../audit/canonical";
import type { CompanyKey } from "../crypto/keyring";
import type { Db } from "../db/db";
import { place } from "./entry";
import type { Stamp } from "./grants";
import { payloadOf, type EventPayload } from "./outbox";
import type { Principal } from "./principal";
import {
  currentMethod,
  heldBalances,
  latestBooked,
} from "./accrual-store";
import { accountFacts, activeRules } from "./rules-store";
import { activeSchedules, postedIn } from "./schedules";

/** What the month end needs from the people and the pay data. */
export interface MonthEndInput {
  /** "YYYY-MM". */
  period: string;
  /** Everyone the provision covers (the source adapter builds it). */
  people: readonly AccrualPerson[];
  /** Everyone whose month's pay is accrued when no run covers it. */
  payroll: readonly PayrollAccrualPerson[];
  /** The auditor's figure, for the actuarial method only. */
  suppliedGratuity?: bigint | null;
}

export type ItemKind = "provision" | "actuarial" | "payroll" | "prepaid"
  | "accrued";

export interface PlanItem {
  kind: ItemKind;
  event: PostingEventType;
  rule: { id: string; version: number } | null;
  issues: string[];
  groups: PostingGroup[];
  lines: RuleLineOut[];
  total: bigint;
  /** True when a line sits on a pay-confidential account. */
  pay: boolean;
  detail?: EventPayload["detail"];
  /** Schedules this item carries, with the amount each takes. */
  schedules: { id: string; amount: bigint }[];
}

export interface Plan {
  period: string;
  entryDate: string;
  method: string | null;
  suppliedGratuity: bigint | null;
  items: PlanItem[];
  /** Why the month end cannot go on, as codes; empty when it can. */
  blocked: MonthEndBlocked[];
  flags: AccrualFlag[];
  skipped: AccrualFlag[];
  reversals: string[];
  sources: { key: string; status: string; note: string }[];
  /** Closing balance by person (sealed when stored). */
  closing: Map<string, Balance>;
  opening: Balance;
  closingTotal: Balance;
  adjustmentClosing: bigint;
  hash: string;
}

const wire = (groups: readonly PostingGroup[]) => groups.map((g) => ({
  department: g.department, headcount: g.headcount,
  terms: Object.fromEntries(Object.entries(g.terms).map(([k, v]) =>
    [k, (v ?? 0n).toString()])) }));

interface Draft {
  kind: ItemKind;
  event: PostingEventType;
  groups: PostingGroup[];
  detail?: EventPayload["detail"];
  schedules: { id: string; amount: bigint }[];
}

const blocker = (code: BlockedReasonCode, item: ItemKind | null,
  detail: string | null = null): MonthEndBlocked =>
  ({ code, item, detail });

const PLACE_CODES: readonly string[] = ["PERIOD_CLOSED",
  "PERIOD_SOFT_CLOSED", "NO_OPEN_PERIOD"];

async function judge(tx: Db, p: Principal, s: Stamp, d: Draft,
  entryDate: string, blocked: MonthEndBlocked[]): Promise<PlanItem> {
  const before = blocked.length;
  const item: PlanItem = { kind: d.kind, event: d.event, rule: null,
    issues: [], groups: d.groups, lines: [], total: 0n, pay: false,
    schedules: d.schedules, ...(d.detail === undefined ? {}
      : { detail: d.detail }) };
  const rule = ruleInForce(await activeRules(tx, p.companyId, p.entityId,
    d.event), entryDate);
  if (rule === null) {
    blocked.push(blocker("NO_RULE", d.kind, d.event));
  } else {
    item.rule = { id: rule.id, version: rule.version };
    const r = evaluateRule(rule, { event: d.event, groups: d.groups });
    if (!r.ok) {
      blocked.push(blocker("RULE_REFUSED", d.kind, r.code));
    } else {
      item.lines = r.lines;
      item.total = r.total;
      const accounts = await accountFacts(tx, p.companyId, p.entityId);
      for (const l of r.lines) {
        const a = accounts.get(l.accountCode);
        if (a?.active !== true) {
          blocked.push(blocker("ACCOUNT_NOT_OPEN", d.kind,
            l.accountCode));
        } else if (a.class === "pay-confidential") item.pay = true;
      }
    }
  }
  try {
    await place(tx, p, s, "system", entryDate, "-");
  } catch (x) {
    if (!(x instanceof EngineError)) throw x;
    blocked.push(PLACE_CODES.includes(x.code)
      ? blocker(x.code as BlockedReasonCode, d.kind)
      : blocker("POSTING_REFUSED", d.kind, x.code));
  }
  item.issues = blocked.slice(before).map((b) => b.code);
  return item;
}

const sorted = (xs: readonly string[]) => [...xs].sort();

/** Journals of an auto-reversing source with no reversal yet. */
export async function dueReversals(tx: Db, companyId: string,
  entityId: string, period: string): Promise<string[]> {
  const rows = await tx.query<{ id: string }>(
    `SELECT j.id FROM journals j
     WHERE j.company_id = $1 AND j.entity_id = $2
       AND j.source_type = ANY($3::text[]) AND j.reverses_id IS NULL
       AND j.posting_date < $4::date
       AND NOT EXISTS (SELECT 1 FROM journals r
         WHERE r.company_id = j.company_id AND r.reverses_id = j.id)
     ORDER BY j.chain_seq`, [companyId, entityId,
      `{${AUTO_REVERSE_SOURCES.join(",")}}`, `${period}-01`]);
  return rows.map((r) => r.id);
}

async function payRunCovers(tx: Db, companyId: string, entityId: string,
  period: string, entryDate: string): Promise<boolean> {
  const [r] = await tx.query(
    `SELECT 1 FROM posting_events WHERE company_id = $1 AND entity_id = $2
       AND event = 'pay-run' AND entry_date BETWEEN $3 AND $4`,
    [companyId, entityId, `${period}-01`, entryDate]);
  return r !== undefined;
}

/** The provision and, for the actuarial method, its difference. */
function provisionDrafts(input: MonthEndInput, method: string,
  held: { people: Map<string, Balance>; adjustment: bigint },
  entryDate: string, plan: Plan): Draft[] {
  const targets = provisionTargets(input.people, entryDate,
    method as AccrualMethod);
  plan.flags.push(...targets.flags);
  const roll = rollProvision(targets, held.people);
  plan.closing = roll.closing;
  plan.opening = roll.opening;
  plan.closingTotal = roll.closingTotal;
  const employees = targets.people.map((t) => {
    const o = held.people.get(t.ref) ?? { gratuity: 0n, leave: 0n };
    const d = (a: bigint, b: bigint) => (a > b ? a - b : 0n).toString();
    return { ref: t.ref, terms: {
      "accrual.gratuity-up": d(t.gratuity, o.gratuity),
      "accrual.gratuity-down": d(o.gratuity, t.gratuity),
      "accrual.leave-up": d(t.leave, o.leave),
      "accrual.leave-down": d(o.leave, t.leave) } };
  });
  const out: Draft[] = [{ kind: "provision", event: "accrual-run",
    groups: roll.groups, detail: { employees }, schedules: [] }];
  if (method === "actuarial-supplied") {
    const m = actuarialMovement(input.suppliedGratuity ?? 0n,
      roll.closingTotal.gratuity, held.adjustment);
    plan.adjustmentClosing = m.closing;
    const terms: Partial<Record<PostingTerm, bigint>> = {};
    if (m.up > 0n) terms["accrual.actuarial-up"] = m.up;
    if (m.down > 0n) terms["accrual.actuarial-down"] = m.down;
    if (m.up > 0n || m.down > 0n) {
      out.push({ kind: "actuarial", event: "accrual-adjustment",
        groups: [{ department: null, headcount: 0, terms }],
        schedules: [] });
    }
  }
  return out;
}

const nothing = (g: readonly PostingGroup[]) => g.every((x) =>
  Object.values(x.terms).every((v) => (v ?? 0n) === 0n));

/**
 * The dry run: everything the month end would post, judged against the
 * rules in force, the chart and the period lock, with nothing written.
 * The same function runs again at booking; the hash must match.
 */
export async function planMonthEnd(tx: Db, key: CompanyKey, p: Principal,
  s: Stamp, input: MonthEndInput): Promise<Plan> {
  const entryDate = periodEnd(input.period);
  const method = await currentMethod(tx, p.companyId, p.entityId);
  const plan: Plan = { period: input.period, entryDate, method,
    suppliedGratuity: input.suppliedGratuity ?? null, items: [],
    blocked: [], flags: [], skipped: [], reversals: [],
    sources: accrualSourceStatuses(entryDate),
    closing: new Map(), opening: { gratuity: 0n, leave: 0n },
    closingTotal: { gratuity: 0n, leave: 0n }, adjustmentClosing: 0n,
    hash: "" };
  const last = await latestBooked(tx, p.companyId, p.entityId);
  if (last !== null && `${last.year}-${String(last.month).padStart(2,
    "0")}` >= input.period) {
    plan.blocked.push(blocker("MONTH_END_OUT_OF_ORDER", null));
  }
  const held = await heldBalances(tx, key, p.companyId, p.entityId,
    input.period);
  plan.adjustmentClosing = held.adjustment;
  const drafts: Draft[] = [];
  if (input.people.length > 0 || held.people.size > 0) {
    if (method === null) {
      plan.blocked.push(blocker("ACCRUAL_METHOD_NOT_SET", "provision"));
    } else if (method === "actuarial-supplied" &&
      input.suppliedGratuity == null) {
      plan.blocked.push(blocker("ACTUARIAL_FIGURE_MISSING",
        "provision"));
    } else {
      drafts.push(...provisionDrafts(input, method, held, entryDate,
        plan));
    }
  }
  if (input.payroll.length > 0 && !await payRunCovers(tx, p.companyId,
    p.entityId, input.period, entryDate)) {
    const a = payrollAccrual(input.payroll, input.period,
      `${input.period}-01`, entryDate);
    plan.skipped.push(...a.skipped);
    drafts.push({ kind: "payroll", event: "payroll-accrual",
      groups: a.groups, schedules: [] });
  }
  const done = await postedIn(tx, p.companyId, p.entityId, input.period);
  const live: Schedule[] = (await activeSchedules(tx, p.companyId,
    p.entityId)).filter((x) => !done.has(x.id));
  for (const kind of ["prepaid", "accrued"] as const) {
    const mine = live.map((x) => ({ x, amount: scheduleAmount(x,
      input.period) })).filter((m) => m.x.kind === kind && m.amount > 0n);
    drafts.push({ kind, event: kind === "prepaid" ? "prepayment-release"
      : "expense-accrual", schedules: mine.map((m) => ({ id: m.x.id,
      amount: m.amount })), groups: scheduleGroups(mine.map((m) => ({
      klass: m.x.klass, amount: m.amount }))) });
  }
  for (const d of drafts) {
    if (nothing(d.groups)) continue;
    plan.items.push(await judge(tx, p, s, d, entryDate, plan.blocked));
  }
  plan.reversals = await dueReversals(tx, p.companyId, p.entityId,
    input.period);
  plan.hash = sha256Hex(canonicalJson({ v: 1, period: plan.period,
    method, supplied: plan.suppliedGratuity,
    items: plan.items.map((i) => ({ kind: i.kind, event: i.event,
      rule: i.rule, groups: wire(i.groups), schedules: i.schedules,
      detail: i.detail ?? null })),
    closing: sorted([...plan.closing.entries()].map(([r, b]) =>
      `${r}:${b.gratuity}:${b.leave}`)),
    adjustment: plan.adjustmentClosing, reversals: plan.reversals }));
  return plan;
}

/** A flag as a reader sees it: no person and no reason without pay. */
export interface ViewFlag {
  ref: string | null;
  code: string;
  reason: string | null;
}

export interface PlanView {
  period: string;
  method: string | null;
  hash: string;
  /** True when pay amounts are hidden from this reader. */
  masked: boolean;
  blocked: MonthEndBlocked[];
  flags: ViewFlag[];
  skipped: ViewFlag[];
  reversals: number;
  sources: Plan["sources"];
  items: { kind: ItemKind; ruleId: string | null;
    ruleVersion: number | null; issues: string[];
    total: string | null; lines: { accountCode: string;
      debit: string | null; credit: string | null }[] }[];
  opening: { gratuity: string; leave: string } | null;
  closing: { gratuity: string; leave: string } | null;
}

const fmt = (f: bigint) => `${f < 0n ? "-" : ""}${(f < 0n ? -f : f) /
  100n}.${String((f < 0n ? -f : f) % 100n).padStart(2, "0")}`;

/**
 * What a reader may see of a plan. A holder of view-pay-cost sees every
 * amount. Anyone else sees the structure (which rule, which accounts,
 * what blocks it) with every amount of a pay item hidden, and no
 * balance: debits equal credits, so one visible figure would give away
 * the hidden ones, the way a masked journal hides its whole body.
 */
export function viewOf(plan: Plan, p: Principal): PlanView {
  const see = p.grants.has("view-pay-cost");
  // Decision (docs/decisions/2026-11-30-month-end-flags.md): a flag
  // names a person and why (a national with no gratuity, a part
  // month). Without view-pay-cost the code and the count stay; the
  // person and the reason go.
  const shown = (f: AccrualFlag): ViewFlag => see ? f
    : { ref: null, code: f.code, reason: null };
  // Provision, actuarial and payroll items are pay by kind, whatever
  // their lines say; balances are provision data on their own.
  const payKind = (i: PlanItem) => i.pay || i.kind === "provision" ||
    i.kind === "actuarial" || i.kind === "payroll";
  const masked = !see && (plan.items.some(payKind) ||
    plan.opening.gratuity !== 0n || plan.opening.leave !== 0n ||
    plan.closingTotal.gratuity !== 0n || plan.closingTotal.leave !== 0n ||
    plan.adjustmentClosing !== 0n);
  return { period: plan.period, method: plan.method, hash: plan.hash,
    masked, blocked: plan.blocked, flags: plan.flags.map(shown),
    skipped: plan.skipped.map(shown), reversals: plan.reversals.length,
    sources: plan.sources,
    items: plan.items.map((i) => {
      const hidden = !see && payKind(i);
      return { kind: i.kind, ruleId: i.rule?.id ?? null,
        ruleVersion: i.rule?.version ?? null, issues: i.issues,
        total: hidden ? null : fmt(i.total),
        lines: i.lines.map((l) => ({ accountCode: l.accountCode,
          debit: hidden ? null : fmt(l.debit),
          credit: hidden ? null : fmt(l.credit) })) };
    }),
    opening: !see ? null : { gratuity: fmt(plan.opening.gratuity),
      leave: fmt(plan.opening.leave) },
    closing: !see ? null : { gratuity: fmt(plan.closingTotal.gratuity),
      leave: fmt(plan.closingTotal.leave) } };
}

/** The reasons as one line of codes, for the refusal's detail. */
export const reasonLine = (b: readonly MonthEndBlocked[]): string =>
  b.map((r) => `${r.item === null ? "" : `${r.item}: `}${r.code}${
    r.detail === null ? "" : ` (${r.detail})`}`).join("; ");

export const payloadOfItem = (i: PlanItem): EventPayload =>
  payloadOf(i.groups, i.detail);
