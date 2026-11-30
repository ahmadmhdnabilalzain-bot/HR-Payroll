import type { TrackerItem } from "./port";

/**
 * FICTIONAL sample items from two sample trackers. They read like
 * ordinary work titles; none names a person, and the dates are before
 * the demo's today. Three pairs overlap on purpose: two across teams
 * above the starting setting, one just below it, and some that do not.
 */
const A = "Sample tracker 1";
const B = "Sample tracker 2";

export const SAMPLE_ITEMS: readonly TrackerItem[] = [
  { id: "t1-01", tracker: A, team: "Finance", created: "2026-10-12",
    status: "open", title: "Update vendor onboarding checklist" },
  { id: "t2-01", tracker: B, team: "Operations", created: "2026-10-19",
    status: "doing", title: "Vendor onboarding checklist update" },
  { id: "t1-02", tracker: A, team: "IT", created: "2026-10-26",
    status: "open", title: "Prepare quarterly access review report" },
  { id: "t2-02", tracker: B, team: "Legal", created: "2026-10-05",
    status: "open", title: "Quarterly access review report for audit" },
  { id: "t1-03", tracker: A, team: "Facilities", created: "2026-10-06",
    status: "open", title: "Renew office lease documents" },
  { id: "t2-03", tracker: B, team: "Legal", created: "2026-10-07",
    status: "open", title: "Review lease renewal documents" },
  { id: "t1-04", tracker: A, team: "HR", created: "2026-10-08",
    status: "doing", title: "Draft induction pack for new starters" },
  { id: "t2-04", tracker: B, team: "Operations", created: "2026-10-09",
    status: "open", title: "Order stationery for the branch network" },
  { id: "t1-05", tracker: A, team: "Finance", created: "2026-10-13",
    status: "open", title: "Reconcile supplier statements for October" },
  { id: "t2-05", tracker: B, team: "Finance", created: "2026-10-14",
    status: "open", title: "Reconcile supplier statements October close" },
  { id: "t2-06", tracker: B, team: "IT", created: "2026-09-14",
    status: "done", title: "Draft induction pack for new starters" },
  { id: "t1-06", tracker: A, team: "Operations", created: "2026-10-15",
    status: "open", title: "Plan the December branch rota" },
];
