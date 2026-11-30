/**
 * The plan of a leaver's checklist: which steps there are, who they
 * belong to and when each falls due, as days from the last working day.
 * These are the company's own entries (FICTIONAL sample values), not a
 * rule of law. Company-owned systems only: nothing here names or reads
 * a personal account.
 */
export type StepKind = "revoke" | "logcheck" | "devices" | "handover" |
  "contract" | "rotate";

export interface Plan {
  kind: StepKind;
  /** Days from the last working day to the due date (may be negative). */
  offset: number;
  /** The IT manager sees and may mark this step; the others are HR's. */
  it: boolean;
}

export const PLAN: readonly Plan[] = [
  { kind: "contract", offset: -7, it: false },
  { kind: "handover", offset: -7, it: false },
  { kind: "revoke", offset: 0, it: true },
  { kind: "devices", offset: 0, it: true },
  { kind: "rotate", offset: 1, it: true },
  { kind: "logcheck", offset: 3, it: true },
];

/** The company systems whose own access log is worth a manual check. */
export const LOG_SYSTEMS: readonly string[] = ["mail", "files", "vpn",
  "apps", "customers"];

/** How far back the person checking looks in each system's log. */
export const LOOKBACK_DAYS = 30;

/** How long after the last day a leaver stays on the list (days). */
export const KEEP_DAYS = 90;
