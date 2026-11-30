import { z } from "zod";
import type { FinanceGrant } from "./ledger-grants";

/**
 * The shape every approval subject type must have. The database check
 * (migration 1800) and the contract use this one pattern, so a new
 * module adds a type with no migration.
 */
export const SUBJECT_TYPE_SHAPE = /^[a-z][a-z0-9-]{1,39}$/;
export const SUBJECT_TYPE_SHAPE_SQL = "^[a-z][a-z0-9-]{1,39}$";

export const SubjectType = z.string().regex(SUBJECT_TYPE_SHAPE);
export type SubjectType = z.infer<typeof SubjectType>;

/**
 * `amount`: tiers on the subject total (as expense claims). `no-amount`:
 * one step list, every tier applies (a lock, a rule change, a close).
 */
export const ChainMode = z.enum(["amount", "no-amount"]);
export type ChainMode = z.infer<typeof ChainMode>;

export interface SubjectRegistration {
  type: SubjectType;
  /** The module that owns the type. */
  module: "expenses" | "finance" | "hiring";
  chainMode: ChainMode;
  /** True: the subject has a claimant employee (never approves). */
  needsClaimant: boolean;
  /** Deciding needs a step-up (MFA) session. */
  mfaToDecide: boolean;
  /** The chain is fixed; a change is refused (CHAIN_LOCKED). */
  chainLocked: boolean;
  /** Where the default who-signs row lives. */
  whoSigns: { browserRow: string } | { grantSteps: FinanceGrant[] };
}

const finance = (type: SubjectType, chainMode: ChainMode,
  mfaToDecide: boolean, grant: FinanceGrant): SubjectRegistration =>
  ({ type, module: "finance", chainMode, needsClaimant: false,
    mfaToDecide, chainLocked: false, whoSigns: { grantSteps: [grant] } });

/** Expense claims: the first subject (Plan 6). */
export const EXPENSE_SUBJECTS: readonly SubjectRegistration[] = [
  { type: "expense-claim", module: "expenses", chainMode: "amount",
    needsClaimant: true, mfaToDecide: false, chainLocked: false,
    whoSigns: { browserRow: "expense" } },
];

/**
 * Finance subjects (spec 3.11). The names are reserved here; a handler
 * is added by the slice that owns each (A1a to B). The default chain is
 * one grant step; a tenant sets its own, with a floor of two people.
 */
export const FINANCE_SUBJECTS: readonly SubjectRegistration[] = [
  finance("journal", "amount", false, "approve"),
  finance("bill", "amount", false, "approve"),
  finance("payment-batch", "amount", false, "approve"),
  finance("period-close", "no-amount", true, "close-period"),
  finance("rule-change", "no-amount", true, "manage-rules"),
  finance("gl-release", "no-amount", true, "release"),
  finance("supplier-change", "no-amount", true, "approve"),
  finance("tax-decision", "no-amount", true, "approve"),
];

/**
 * Hiring requisitions: the subject type is reserved here. The chain
 * (HR alone, HR then the General Manager, or HR, Finance, then the
 * General Manager) is the request's own, fixed when it is raised, so
 * the spine's tenant chain is locked and a change is refused.
 */
export const HIRING_SUBJECTS: readonly SubjectRegistration[] = [
  { type: "requisition", module: "hiring", chainMode: "no-amount",
    needsClaimant: false, mfaToDecide: false, chainLocked: true,
    whoSigns: { browserRow: "requisition" } },
];

/** Every module's list; a new module appends its own list here. */
export const SUBJECT_REGISTRY: readonly SubjectRegistration[] = [
  ...EXPENSE_SUBJECTS, ...FINANCE_SUBJECTS, ...HIRING_SUBJECTS];

const FALLBACK: Omit<SubjectRegistration, "type"> = {
  module: "expenses", chainMode: "amount", needsClaimant: true,
  mfaToDecide: false, chainLocked: false,
  whoSigns: { browserRow: "none" } };

/** A type's registration; an unregistered type gets the expense rules. */
export function registrationFor(type: SubjectType): SubjectRegistration {
  return SUBJECT_REGISTRY.find((r) => r.type === type)
    ?? { ...FALLBACK, type };
}
