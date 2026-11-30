import {
  BUILTIN_RULES,
  clearingEvent,
  clearingRules,
  dryRun,
  EXPENSE_BUILTIN_RULES,
  SAMPLE_EXPENSE_EVENTS,
  ledgerFils,
  otherPayRules,
  originationEvent,
  originationRules,
  SAMPLE_BILLS,
  type AccountFacts,
  type PostingEventInput,
  type PostingEventType,
  type PostingRule,
  type RuleLine,
} from "@payroll/engine";
import { appendAudit } from "../audit/audit";
import { canonicalJson, sha256Hex } from "../audit/canonical";
import { CodedError } from "../coded-error";
import type { Db } from "../db/db";
import { logAction } from "./actions";
import type { Stamp } from "./grants";
import { lockHead } from "./journal-post";
import { assertGrant, assertStepUp, type Principal } from "./principal";

const SUBJECT = "rule-change";
const RULE_ID = /^[a-z][a-z0-9-]{1,59}$/;

/** One balanced sample per event: a rule must balance on it (3.6). */
export const SAMPLE_EVENTS: Record<PostingEventType, PostingEventInput> = {
  "pay-run": { event: "pay-run", groups: [
    { department: "00000000-0000-4000-8000-0000000000d1", headcount: 5,
      terms: { "earnings.basic": 100_000n,
        "earnings.housing-transport": 40_000n,
        "earnings.other-allowances": 10_000n, "earnings.overtime": 5_000n,
        "earnings.other-pay": 2_000n, "employer.social": 8_000n } },
    { department: null, headcount: 5, terms: { "net.file": 120_000n,
      "net.held": 10_000n, "social.security": 20_000n,
      "deduction.loan": 5_000n, "deduction.fine": 2_000n,
      "deduction.other": 8_000n } }] },
  "pay-run-correction": { event: "pay-run-correction", groups: [] },
  "final-settlement": { event: "final-settlement", groups: [
    { department: null, headcount: 1, terms: { "settlement.gratuity":
      12_000n, "settlement.leave": 3_000n, "settlement.net": 15_000n,
      "provision.gratuity-held": 5_000n, "provision.leave-held": 1_000n,
      "settlement.gratuity-short": 7_000n,
      "settlement.leave-short": 2_000n } }] },
  "accrual-run": { event: "accrual-run", groups: [
    { department: "00000000-0000-4000-8000-0000000000d1", headcount: 5,
      terms: { "accrual.gratuity-up": 10_000n,
        "accrual.gratuity-down": 2_000n, "accrual.leave-up": 4_000n,
        "accrual.leave-down": 1_000n } }] },
  "accrual-adjustment": { event: "accrual-adjustment", groups: [
    { department: null, headcount: 0, terms: {
      "accrual.actuarial-up": 5_000n,
      "accrual.actuarial-down": 1_000n } }] },
  "payroll-accrual": { event: "payroll-accrual", groups: [
    { department: "00000000-0000-4000-8000-0000000000d1", headcount: 5,
      terms: { "earnings.basic": 100_000n,
        "earnings.housing-transport": 40_000n,
        "earnings.other-allowances": 10_000n, "earnings.overtime": 5_000n,
        "earnings.other-pay": 2_000n } },
    { department: null, headcount: 0, terms: {
      "accrual.payroll": 157_000n } }] },
  "prepayment-release": { event: "prepayment-release", groups: [
    { department: null, headcount: 0, terms: { "schedule.software": 1_000n,
      "schedule.medical-insurance": 500n,
      "schedule.vehicle-insurance": 200n,
      "schedule.government-fees": 100n,
      "schedule.professional-fees": 300n, "schedule.total": 2_100n } }] },
  "expense-accrual": { event: "expense-accrual", groups: [
    { department: null, headcount: 0, terms: { "schedule.software": 1_000n,
      "schedule.medical-insurance": 500n,
      "schedule.vehicle-insurance": 200n,
      "schedule.government-fees": 100n,
      "schedule.professional-fees": 300n, "schedule.total": 2_100n } }] },
  "salary-file-release": clearingEvent("salary-file-release",
    ledgerFils(100_000n)),
  "statement-match": clearingEvent("statement-match",
    ledgerFils(100_000n)),
  "other-payment": { event: "other-payment", groups: [{ department: null,
    headcount: 1, terms: { "earnings.other-pay": 100_000n,
      "other.owed": 60_000n, "other.reimbursement": 40_000n } }] },
  "other-payment-release": { event: "other-payment-release", groups: [
    { department: null, headcount: 1, terms: { "other.owed": 60_000n,
      "other.reimbursement": 20_000n, "release.owed": 20_000n,
      "release.cleared": 100_000n } }] },
  "staff-origination": originationEvent("loan", ledgerFils(100_000n)),
  ...SAMPLE_EXPENSE_EVENTS,
  bill: SAMPLE_BILLS.bill,
  "bill-credit-note": SAMPLE_BILLS["bill-credit-note"],
};

export interface RuleVersionRow {
  rule_id: string;
  version: number;
  event: PostingEventType;
  definition: { series: string; lines: RuleLine[] };
  effective_from: string;
  status: string;
  builtin: boolean;
  proposed_by: string;
  definition_hash: string;
}

const COLS = `rule_id, version, event, definition, effective_from, status,
  builtin, proposed_by, definition_hash`;

export const ruleOf = (r: RuleVersionRow): PostingRule => ({
  id: r.rule_id, version: r.version, event: r.event,
  series: r.definition.series, effectiveFrom: r.effective_from,
  lines: r.definition.lines });

const hashOf = (r: Pick<PostingRule, "event" | "series" | "effectiveFrom"
  | "lines">) => sha256Hex(canonicalJson({ event: r.event, series: r.series,
  effectiveFrom: r.effectiveFrom, lines: r.lines }));

/** Every active account of the entity, as the dry run needs them. */
export async function accountFacts(tx: Db, companyId: string,
  entityId: string): Promise<Map<string, AccountFacts>> {
  const rows = await tx.query<{ code: string; class: string;
    active: boolean }>(
    `SELECT code, class, active FROM ledger_accounts
     WHERE company_id = $1 AND entity_id = $2`, [companyId, entityId]);
  return new Map(rows.map((r) => [r.code, { class: r.class,
    active: r.active }]));
}

/**
 * The built-in versions (Appendix B), written once per entity as active
 * and marked built-in: they come with the product and are reviewed
 * with it, not decided by a person here. Safe to call again.
 */
export async function ensureBuiltinRules(tx: Db, companyId: string,
  entityId: string, userId: string, at: string): Promise<void> {
  const [ent] = await tx.query<{ mode: "sub-ledger" | "books" }>(
    `SELECT mode FROM ledger_entities WHERE company_id = $1 AND id = $2`,
    [companyId, entityId]);
  // The clearing rules name the mode's own cash account (1010 or 1095).
  const rules = ent === undefined ? BUILTIN_RULES
    : [...BUILTIN_RULES, ...clearingRules(ent.mode),
      ...originationRules(ent.mode), ...otherPayRules,
      ...EXPENSE_BUILTIN_RULES];
  for (const r of rules) {
    await tx.query(
      `INSERT INTO posting_rule_versions (company_id, entity_id, rule_id,
         version, event, definition, definition_hash, effective_from,
         builtin, status, proposed_by, proposed_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, true, 'active', $9, $10)
       ON CONFLICT DO NOTHING`,
      [companyId, entityId, r.id, r.version, r.event,
        JSON.stringify({ series: r.series, lines: r.lines }), hashOf(r),
        r.effectiveFrom, userId, at]);
  }
}

/** Active versions of the entity for one event, highest first. */
export async function activeRules(tx: Db, companyId: string,
  entityId: string, event: PostingEventType): Promise<PostingRule[]> {
  const rows = await tx.query<RuleVersionRow>(
    `SELECT ${COLS} FROM posting_rule_versions
     WHERE company_id = $1 AND entity_id = $2 AND event = $3
       AND status = 'active' ORDER BY version DESC`,
    [companyId, entityId, event]);
  return rows.map(ruleOf);
}

export async function listRuleVersions(tx: Db, companyId: string,
  entityId: string): Promise<RuleVersionRow[]> {
  return tx.query<RuleVersionRow>(
    `SELECT ${COLS} FROM posting_rule_versions
     WHERE company_id = $1 AND entity_id = $2
     ORDER BY rule_id, version`, [companyId, entityId]);
}

export interface RuleProposal {
  ruleId: string;
  event: PostingEventType;
  series: string;
  effectiveFrom: string;
  lines: readonly RuleLine[];
}

async function refuseIfFailing(tx: Db, p: Principal, rule: PostingRule)
  : Promise<void> {
  const issues = dryRun(rule, await accountFacts(tx, p.companyId,
    p.entityId), SAMPLE_EVENTS[rule.event]);
  if (issues.length > 0) {
    throw new CodedError("RULE_DRY_RUN_FAILED",
      "The rule does not pass its dry run", { issues: issues.map((i) =>
        `${i.code}: ${i.detail}`).join("; ") });
  }
}

const subjectId = (p: Principal, ruleId: string, version: number) =>
  `${p.entityId}:${ruleId}:${version}`;

/**
 * Step one of a rule change: a holder of manage-rules proposes the next
 * version of a rule. It must pass its dry run (balance on a sample, open
 * accounts, no pay on a non-pay-confidential account). It changes
 * nothing until a different holder signs it off in a step-up session.
 */
export async function proposeRule(tx: Db, p: Principal, s: Stamp,
  r: RuleProposal): Promise<number> {
  assertGrant(p, "manage-rules");
  if (!RULE_ID.test(r.ruleId) || !/^[A-Z]{1,4}$/.test(r.series)) {
    throw new CodedError("RULE_SHAPE", "A rule id and a series are words");
  }
  await lockHead(tx, p.companyId, p.entityId);
  // The shipped versions come first, so a proposal for a shipped rule
  // is always the next version and never takes the built-in's number.
  await ensureBuiltinRules(tx, p.companyId, p.entityId, p.userId, s.at);
  const [top] = await tx.query<{ v: number | null }>(
    `SELECT max(version) AS v FROM posting_rule_versions
     WHERE company_id = $1 AND entity_id = $2 AND rule_id = $3`,
    [p.companyId, p.entityId, r.ruleId]);
  const version = (top?.v ?? 0) + 1;
  const rule: PostingRule = { id: r.ruleId, version, event: r.event,
    series: r.series, effectiveFrom: r.effectiveFrom, lines: r.lines };
  await refuseIfFailing(tx, p, rule);
  const hash = hashOf(rule);
  await tx.query(
    `INSERT INTO posting_rule_versions (company_id, entity_id, rule_id,
       version, event, definition, definition_hash, effective_from,
       status, proposed_by, proposed_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'proposed', $9, $10)`,
    [p.companyId, p.entityId, r.ruleId, version, r.event,
      JSON.stringify({ series: r.series, lines: r.lines }), hash,
      r.effectiveFrom, p.userId, s.at]);
  await logAction(tx, { companyId: p.companyId, entityId: p.entityId,
    subjectType: SUBJECT, subjectId: subjectId(p, r.ruleId, version),
    action: "request", userId: p.userId, contentHash: hash, at: s.at,
    newId: s.newId });
  await appendAudit(tx, { companyId: p.companyId, at: s.at,
    actorUserId: p.userId, action: "ledger.rule-proposed",
    entityType: "posting-rule", entityId: null, data: {} });
  return version;
}

async function loadVersion(tx: Db, p: Principal, ruleId: string,
  version: number): Promise<RuleVersionRow> {
  const [r] = await tx.query<RuleVersionRow>(
    `SELECT ${COLS} FROM posting_rule_versions
     WHERE company_id = $1 AND entity_id = $2 AND rule_id = $3
       AND version = $4 FOR UPDATE`,
    [p.companyId, p.entityId, ruleId, version]);
  if (r === undefined) {
    throw new CodedError("RULE_NOT_FOUND", "No such rule version");
  }
  if (r.status !== "proposed") {
    throw new CodedError("RULE_NOT_WAITING", "This version is not waiting");
  }
  return r;
}

/**
 * Step two: a different manage-rules holder, in a step-up session,
 * signs off exactly the definition that was proposed. It is dry-run
 * again against the accounts as they are now.
 */
export async function signOffRule(tx: Db, p: Principal, s: Stamp,
  ruleId: string, version: number): Promise<void> {
  assertGrant(p, "manage-rules");
  assertStepUp(p);
  await lockHead(tx, p.companyId, p.entityId);
  const r = await loadVersion(tx, p, ruleId, version);
  await refuseIfFailing(tx, p, ruleOf(r));
  await logAction(tx, { companyId: p.companyId, entityId: p.entityId,
    subjectType: SUBJECT, subjectId: subjectId(p, ruleId, version),
    action: "sign-off", userId: p.userId, contentHash: r.definition_hash,
    at: s.at, newId: s.newId });
  await tx.query(
    `UPDATE posting_rule_versions SET status = 'active', decided_by = $5,
       decided_at = $6, step_up_checked = true
     WHERE company_id = $1 AND entity_id = $2 AND rule_id = $3
       AND version = $4`,
    [p.companyId, p.entityId, ruleId, version, p.userId, s.at]);
  await appendAudit(tx, { companyId: p.companyId, at: s.at,
    actorUserId: p.userId, action: "ledger.rule-signed-off",
    entityType: "posting-rule", entityId: null, data: {} });
}

/** A different holder declines a waiting version. */
export async function declineRule(tx: Db, p: Principal, s: Stamp,
  ruleId: string, version: number): Promise<void> {
  assertGrant(p, "manage-rules");
  const r = await loadVersion(tx, p, ruleId, version);
  if (r.proposed_by === p.userId) {
    throw new CodedError("SOD_REFUSED",
      "You proposed this version, so you cannot decline it");
  }
  await tx.query(
    `UPDATE posting_rule_versions SET status = 'declined', decided_by = $5,
       decided_at = $6 WHERE company_id = $1 AND entity_id = $2
       AND rule_id = $3 AND version = $4`,
    [p.companyId, p.entityId, ruleId, version, p.userId, s.at]);
  await appendAudit(tx, { companyId: p.companyId, at: s.at,
    actorUserId: p.userId, action: "ledger.rule-declined",
    entityType: "posting-rule", entityId: null, data: {} });
}
