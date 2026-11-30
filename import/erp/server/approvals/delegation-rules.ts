/**
 * Pure rules of approval delegation (leave cover). A delegation lets `toUser` decide what
 * `fromUser` could decide, on the calendar days from `startsOn` to `endsOn` inclusive.
 */

export type DelegationLike = {
  fromUserId: string;
  toUserId: string;
  startsOn: Date;
  endsOn: Date;
  /** Document types covered; empty means all. */
  docTypes: readonly string[];
  revokedAt: Date | null;
};

/** The longest cover one delegation may give, so a forgotten delegation does not run for ever. */
export const MAX_DELEGATION_DAYS = 180;

const DAY_MS = 86_400_000;

/** True when the delegation is in force on `day` (a calendar day as UTC midnight). */
export function isDelegationActive(delegation: DelegationLike, day: Date): boolean {
  if (delegation.revokedAt) return false;
  return delegation.startsOn.getTime() <= day.getTime() && day.getTime() <= delegation.endsOn.getTime();
}

/** True when the delegation is in force on `day` and covers documents of `docType`. */
export function delegationCovers(delegation: DelegationLike, docType: string, day: Date): boolean {
  return (
    isDelegationActive(delegation, day) && (delegation.docTypes.length === 0 || delegation.docTypes.includes(docType))
  );
}

/** Why a new delegation cannot be saved, or null when it can. */
export function delegationProblem(
  input: { fromUserId: string; toUserId: string; startsOn: Date; endsOn: Date },
  today: Date,
): string | null {
  if (input.fromUserId === input.toUserId) return "Choose someone else to cover your approvals.";
  if (input.endsOn.getTime() < input.startsOn.getTime())
    return "The last day of cover is before the first day. Check the dates.";
  if (input.endsOn.getTime() < today.getTime()) return "The cover ends in the past. Choose dates from today onwards.";
  const days = Math.round((input.endsOn.getTime() - input.startsOn.getTime()) / DAY_MS) + 1;
  if (days > MAX_DELEGATION_DAYS)
    return `Cover can last at most ${MAX_DELEGATION_DAYS} days. Add a new delegation after that.`;
  return null;
}

/** The users whose approvals `userId` may act on for `docType` on `day`. */
export function delegatorsOf(
  delegations: readonly DelegationLike[],
  userId: string,
  docType: string,
  day: Date,
): string[] {
  return delegations.filter((d) => d.toUserId === userId && delegationCovers(d, docType, day)).map((d) => d.fromUserId);
}
