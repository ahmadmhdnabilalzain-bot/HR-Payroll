import type {
  ExpiryView, WaitingView,
} from "../views";

export interface DecisionLabels {
  signOff: "approvals.signOff";
  signingOff: "approvals.signingOff";
  signedOff: "approvals.signedOff";
}

/**
 * Every decision is "sign off" (and "signed off"), never "approve" or
 * "approved", whatever the item (product rule). The Decision value
 * "approve" is internal and never shown.
 */
export function decisionLabels(): DecisionLabels {
  return { signOff: "approvals.signOff",
    signingOff: "approvals.signingOff", signedOff: "approvals.signedOff" };
}

const SLA_RANK: Record<WaitingView["sla"], number> = {
  "overdue": 0, "due-today": 1, "on-time": 2,
};

/** Most urgent first: overdue, due today, on time; then earliest due. */
export function sortWaiting(rows: readonly WaitingView[]): WaitingView[] {
  return [...rows].sort((a, b) =>
    SLA_RANK[a.sla] - SLA_RANK[b.sla]
    || (a.dueOn < b.dueOn ? -1 : a.dueOn > b.dueOn ? 1 : 0)
    || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

export type ExpiryBucket = ExpiryView["bucket"];

export interface ExpiryGroup {
  bucket: ExpiryBucket;
  titleKey: "expiries.expired" | "expiries.d30" | "expiries.d60"
    | "expiries.d90";
  rows: ExpiryView[];
}

const BUCKETS: readonly [ExpiryBucket, ExpiryGroup["titleKey"]][] = [
  ["expired", "expiries.expired"], ["30", "expiries.d30"],
  ["60", "expiries.d60"], ["90", "expiries.d90"],
];

/** Non-empty buckets in order; each sorted soonest (or longest gone). */
export function groupExpiries(rows: readonly ExpiryView[]): ExpiryGroup[] {
  return BUCKETS.map(([bucket, titleKey]) => ({
    bucket, titleKey,
    rows: rows.filter((r) => r.bucket === bucket).sort((a, b) =>
      a.daysLeft - b.daysLeft || (a.id < b.id ? -1 : 1)),
  })).filter((g) => g.rows.length > 0);
}
