import { daysBetween } from "../dates";
import type { FlowRules } from "./rules";
import { problem, type Problem } from "./types";

/**
 * Pure rules of approval delegation (leave cover). A delegation lets
 * `toUserId` decide what `fromUserId` could, on the calendar days from
 * `startsOn` to `endsOn` inclusive. Dates are ISO `YYYY-MM-DD`.
 */
export interface Delegation {
  fromUserId: string;
  toUserId: string;
  startsOn: string;
  endsOn: string;
  /** Subject types covered; empty means all. */
  docTypes: readonly string[];
  /** ISO timestamp or null; a revoked delegation covers nothing. */
  revokedAt: string | null;
}

/** True when the delegation is in force on `day`. */
export function isDelegationActive(d: Delegation, day: string): boolean {
  if (d.revokedAt) return false;
  return d.startsOn <= day && day <= d.endsOn;
}

/** In force on `day` and covering documents of `docType`. */
export function delegationCovers(
  d: Delegation,
  docType: string,
  day: string,
): boolean {
  return isDelegationActive(d, day) &&
    (d.docTypes.length === 0 || d.docTypes.includes(docType));
}

/** Why a new delegation cannot be saved, or null when it can. */
export function delegationProblem(
  input: Pick<Delegation, "fromUserId" | "toUserId" | "startsOn" |
    "endsOn">,
  today: string,
  rules: Pick<FlowRules, "maxDelegationDays">,
): Problem | null {
  if (input.fromUserId === input.toUserId) return problem("DELEGATE_SELF");
  if (input.endsOn < input.startsOn) return problem("DELEGATE_DATES");
  if (input.endsOn < today) return problem("DELEGATE_PAST");
  const days = daysBetween(input.startsOn, input.endsOn) + 1;
  if (days > rules.maxDelegationDays) {
    return problem("DELEGATE_TOO_LONG",
      { max: String(rules.maxDelegationDays) });
  }
  return null;
}

/** The users whose approvals `userId` may act on, on `day`. */
export function delegatorsOf(
  delegations: readonly Delegation[],
  userId: string,
  docType: string,
  day: string,
): string[] {
  return delegations
    .filter((d) => d.toUserId === userId && delegationCovers(d, docType, day))
    .map((d) => d.fromUserId);
}

/** The users who may act for any of `approvers` on `day`. */
export function delegatesFor(
  delegations: readonly Delegation[],
  approvers: readonly string[],
  docType: string,
  day: string,
): string[] {
  const out = delegations
    .filter((d) => approvers.includes(d.fromUserId) &&
      delegationCovers(d, docType, day))
    .map((d) => d.toUserId);
  return [...new Set(out)].filter((id) => !approvers.includes(id));
}
