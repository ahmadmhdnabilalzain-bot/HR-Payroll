import { daysBetween } from "../item/util";
import type { Stamp } from "../setup/access/state";

/**
 * The outside accountant's workspace (WP: accountant collaboration).
 * Like the auditor's access, one person from outside is given a window
 * of days; unlike the auditor, the finance officer chooses what is
 * shared with them (a period, a journal, a report) and the accountant
 * may comment on it. Nothing else. Pure types and rules: no screen.
 */
export type ShareKind = "period" | "journal" | "report";

export interface Grant {
  name: string;
  firm: string;
  email: string;
  fromIso: string;
  toIso: string;
  stamp: Stamp;
}

/** One thing shared: what it is, where it is, when and why. */
export interface Share {
  id: string;
  kind: ShareKind;
  /** A month ("2026-09"), a journal id, or a report's area id. */
  ref: string;
  on: string;
  note: string;
  stamp: Stamp;
  /** Taken back by a person; the record stays. */
  withdrawn: Stamp | null;
}

export type Side = "accountant" | "finance";

export interface Comment {
  id: string;
  shareId: string;
  side: Side;
  /** The author's name. */
  by: string;
  on: string;
  text: string;
}

export interface Change {
  id: string;
  what: "given" | "extended" | "revoked";
  /** The end date after an extension. */
  toIso: string | null;
  stamp: Stamp;
}

export interface View {
  id: string;
  n: number;
  shareId: string;
  by: string;
  on: string;
}

export type Status = "none" | "upcoming" | "active" | "ended" | "revoked";

/** The longest a window may run, in days, start to end. */
export const MAX_DAYS = 180;
export const MAX_COMMENT = 600;

/** Where the window stands on a day. After the end date it is over. */
export function statusOf(g: Grant | null, revoked: Stamp | null,
  today: string): Status {
  if (g === null) return "none";
  if (revoked !== null) return "revoked";
  if (today < g.fromIso) return "upcoming";
  return today > g.toIso ? "ended" : "active";
}

export type WindowWhy = "no-end" | "no-start" | "backwards" | "too-long" |
  "not-later" | "in-past";

/** Why a window is refused, or null. Pure; the screen words it. */
export function windowWhy(fromIso: string, toIso: string, today: string,
  current: string | null = null): WindowWhy | null {
  if (fromIso === "") return "no-start";
  if (toIso === "") return "no-end";
  if (toIso < fromIso) return "backwards";
  if (toIso < today) return "in-past";
  if (current !== null && toIso <= current) return "not-later";
  return daysBetween(fromIso, toIso) > MAX_DAYS ? "too-long" : null;
}

/** Comments on one share, oldest first. */
export const threadOf = (all: readonly Comment[], shareId: string)
  : Comment[] => all.filter((c) => c.shareId === shareId);

export const isResolved = (resolved: readonly string[], shareId: string)
  : boolean => resolved.includes(shareId);

/** Open comments: those the accountant wrote on a thread not resolved. */
export function openCount(all: readonly Comment[],
  resolved: readonly string[], shareId: string): number {
  return isResolved(resolved, shareId) ? 0 : threadOf(all, shareId)
    .filter((c) => c.side === "accountant").length;
}

/** The shares the accountant may open: not withdrawn, window active. */
export const visibleShares = (shares: readonly Share[], status: Status)
  : Share[] => status === "active"
  ? shares.filter((s) => s.withdrawn === null) : [];

/** The same thing shared twice is refused. */
export const alreadyShared = (shares: readonly Share[], kind: ShareKind,
  ref: string): boolean => shares.some((s) => s.withdrawn === null &&
  s.kind === kind && s.ref === ref);

export const commentWhy = (text: string): "empty" | "long" | null =>
  text.trim() === "" ? "empty" : text.trim().length > MAX_COMMENT
    ? "long" : null;
