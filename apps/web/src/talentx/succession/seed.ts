import type { SuccEvent } from "./model";

/**
 * Fictional seed, in force only while the switch is on: three critical
 * roles of the sample bank with a few successors, and two pools. The
 * people are the demo's own employee ids; the dates are before the
 * demo's today (2026-10-27). Seeds cannot be taken back.
 */
const HR = { by: "emp-028", role: "hr" as const };
const GM = { by: "emp-001", role: "gm" as const };
const st = (w: typeof HR | typeof GM, on: string) => ({ ...w, on });

export const SEED: readonly SuccEvent[] = [
  { id: "seed-1", stamp: st(HR, "2026-09-02"), undone: false,
    p: { kind: "mark", jobKey: "head-of-corporate", risk: "high",
      reason: "One head leads all corporate clients; no deputy." } },
  { id: "seed-2", stamp: st(GM, "2026-09-02"), undone: false,
    p: { kind: "mark", jobKey: "branch-manager", risk: "medium",
      reason: "Two branches, each run by one manager." } },
  { id: "seed-3", stamp: st(HR, "2026-09-03"), undone: false,
    p: { kind: "mark", jobKey: "finance-manager", risk: "high",
      reason: "Month end close depends on one person." } },
  { id: "seed-4", stamp: st(HR, "2026-09-10"), undone: false,
    p: { kind: "nominate", jobKey: "head-of-corporate",
      personId: "emp-012", readiness: "now",
      note: "Has covered the head during leave." } },
  { id: "seed-5", stamp: st(GM, "2026-09-10"), undone: false,
    p: { kind: "nominate", jobKey: "head-of-corporate",
      personId: "emp-013", readiness: "soon",
      note: "Needs portfolio ownership first." } },
  { id: "seed-6", stamp: st(HR, "2026-09-11"), undone: false,
    p: { kind: "nominate", jobKey: "head-of-corporate",
      personId: "emp-015", readiness: "later",
      note: "Strong with clients, early in the line." } },
  { id: "seed-7", stamp: st(GM, "2026-09-12"), undone: false,
    p: { kind: "nominate", jobKey: "branch-manager",
      personId: "emp-005", readiness: "later",
      note: "Leads the service desk team." } },
  { id: "seed-8", stamp: st(HR, "2026-09-12"), undone: false,
    p: { kind: "nominate", jobKey: "branch-manager",
      personId: "emp-006", readiness: "emergency",
      note: "Can hold the branch for a few days only." } },
  { id: "seed-9", stamp: st(GM, "2026-09-14"), undone: false,
    p: { kind: "nominate", jobKey: "finance-manager",
      personId: "emp-027", readiness: "soon",
      note: "Prepares the close; needs sign-off practice." } },
  { id: "seed-10", stamp: st(HR, "2026-09-15"), undone: false,
    p: { kind: "pool", name: "Future branch managers",
      purpose: "People who could run a branch within three years." } },
  { id: "seed-11", stamp: st(HR, "2026-09-15"), undone: false,
    p: { kind: "add", poolId: "seed-10", personId: "emp-005",
      reason: "Team lead, asked to shadow a branch manager." } },
  { id: "seed-12", stamp: st(HR, "2026-09-15"), undone: false,
    p: { kind: "add", poolId: "seed-10", personId: "emp-006",
      reason: "Steady record on the service desk." } },
  { id: "seed-13", stamp: st(GM, "2026-09-16"), undone: false,
    p: { kind: "pool", name: "Finance leaders",
      purpose: "Accountants who could lead a finance team." } },
  { id: "seed-14", stamp: st(GM, "2026-09-16"), undone: false,
    p: { kind: "add", poolId: "seed-13", personId: "emp-027",
      reason: "Ready for a wider close role." } },
];
