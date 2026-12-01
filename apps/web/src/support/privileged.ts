/**
 * The one place a support seat is judged as a role (security review,
 * support finding B and the allow-list sweep). A support seat carries
 * the base role "employee" and a supportId; it is never privileged, so a
 * check written as "is this role one of these" must go through here.
 * Deny-list checks ("not it") are not enough: they let a support seat by.
 */
export interface SeatLike {
  role: string;
  supportId?: string | null;
}

/** True for a seat signed in from a support seat (it has a seat id). */
export function isSupportSeat(s: { supportId?: string | null }): boolean {
  return typeof s.supportId === "string" && s.supportId !== "";
}

/** True when the seat's role is one of `roles` and it is not support. */
export function isPrivileged<R extends string>(
  s: { role: R; supportId?: string | null }, roles: readonly R[]): boolean {
  return !isSupportSeat(s) && roles.includes(s.role);
}
