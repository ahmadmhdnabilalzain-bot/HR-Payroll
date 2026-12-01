import type { DevEvent } from "./model";

/**
 * Fictional seed, in force only while the switch is on: four plans of
 * the sample bank (Zarqan Demo Bank) in four stages. The people are the
 * demo's own employee ids (HR emp-028, General manager emp-001, the
 * employee persona emp-017, the manager persona emp-016); the dates are
 * before the demo's today (2026-10-27). Seeds cannot be taken back.
 *
 * Draft: Rafiq Hossain (emp-018). In progress with check-ins: Shamma Al
 * Zaabi (emp-019). Waiting for the employee: Jose Reyes (emp-017).
 * Signed by both: Omar Farouk (emp-012).
 */
const HR = { by: "emp-028", role: "hr" as const };
const LM = { by: "emp-016", role: "manager" as const };
const EMP_019 = { by: "emp-019", role: "employee" as const };
const EMP_012 = { by: "emp-012", role: "employee" as const };
const OMAR_LM = { by: "emp-011", role: "manager" as const };
const st = (w: { by: string; role: DevEvent["stamp"]["role"] }, on: string)
  : DevEvent["stamp"] => ({ ...w, on });
const ev = (id: string, stamp: DevEvent["stamp"], p: DevEvent["p"])
  : DevEvent => ({ id, stamp, p, undone: false });

export const SEED: readonly DevEvent[] = [
  // Shamma Al Zaabi: in progress, with check-ins
  ev("dseed-1", st(HR, "2026-08-10"), { kind: "open",
    personId: "emp-019" }),
  ev("dseed-2", st(LM, "2026-08-10"), { kind: "goal", personId: "emp-019",
    title: "Lead the shift handover routine",
    measure: "A signed handover checklist for every shift for one quarter",
    target: "2026-12-31" }),
  ev("dseed-3", st(LM, "2026-08-10"), { kind: "goal", personId: "emp-019",
    title: "Take on the cash-up review",
    measure: "Reviewed with no variance for six weeks running",
    target: "2027-01-31" }),
  ev("dseed-4", st(LM, "2026-08-11"), { kind: "skill", personId: "emp-019",
    skillId: "sk-leading", level: 2 }),
  ev("dseed-5", st(LM, "2026-08-11"), { kind: "action", personId: "emp-019",
    type: "mentoring", title: "Monthly coaching on running a shift",
    provider: "Dr. Salma Ibrahim (mentor)", start: "2026-09-01",
    due: "2026-12-15" }),
  ev("dseed-6", st(LM, "2026-08-12"), { kind: "sign", personId: "emp-019",
    who: "manager" }),
  ev("dseed-7", st(EMP_019, "2026-08-14"),
    { kind: "sign", personId: "emp-019", who: "employee" }),
  ev("dseed-8", st(LM, "2026-09-30"), { kind: "checkin",
    personId: "emp-019", note: "Handover checklist signed on 11 of 13 " +
      "shifts. The Friday weekend shift still needs a lead.",
    status: "on-track", goalId: "dseed-2" }),
  ev("dseed-9", st(LM, "2026-10-20"), { kind: "checkin",
    personId: "emp-019", note: "Cash-up review paused while the new " +
      "counter is installed. Restart in November.",
    status: "behind", goalId: "dseed-3" }),
  ev("dseed-10", st(LM, "2026-10-20"), { kind: "goal-status",
    personId: "emp-019", goalId: "dseed-3", status: "behind" }),
  // Jose Reyes: waiting for the employee's sign-off
  ev("dseed-11", st(LM, "2026-10-05"), { kind: "open",
    personId: "emp-017" }),
  ev("dseed-12", st(LM, "2026-10-05"), { kind: "goal", personId: "emp-017",
    title: "Clear the payments queue within the morning",
    measure: "Every batch released before noon on eight of ten days",
    target: "2027-02-28" }),
  ev("dseed-13", st(LM, "2026-10-05"), { kind: "skill", personId: "emp-017",
    skillId: "sk-payments", level: 3 }),
  ev("dseed-14", st(LM, "2026-10-06"), { kind: "action", personId: "emp-017",
    type: "course", title: "Payment controls course",
    provider: "Zarqan Learning Centre (demo provider)",
    start: "2026-11-02", due: "2026-12-15" }),
  ev("dseed-15", st(LM, "2026-10-07"), { kind: "sign", personId: "emp-017",
    who: "manager" }),
  // Rafiq Hossain: a draft, nothing signed yet
  ev("dseed-16", st(LM, "2026-10-20"), { kind: "open",
    personId: "emp-018" }),
  ev("dseed-17", st(LM, "2026-10-20"), { kind: "skill", personId: "emp-018",
    skillId: "sk-recon", level: 2 }),
  // Omar Farouk: signed by both, no check-ins yet
  ev("dseed-18", st(OMAR_LM, "2026-09-01"), { kind: "open",
    personId: "emp-012" }),
  ev("dseed-19", st(OMAR_LM, "2026-09-01"), { kind: "goal",
    personId: "emp-012", title: "Grow the small business credit book",
    measure: "Named accounts with a signed credit review",
    target: "2027-06-30" }),
  ev("dseed-20", st(OMAR_LM, "2026-09-02"), { kind: "skill",
    personId: "emp-012", skillId: "sk-clients", level: 3 }),
  ev("dseed-21", st(OMAR_LM, "2026-09-02"), { kind: "action",
    personId: "emp-012", type: "course",
    title: "Credit risk for relationship managers",
    provider: "Zarqan Learning Centre (demo provider)",
    start: "2027-01-11", due: "2027-02-26" }),
  ev("dseed-22", st(OMAR_LM, "2026-09-03"), { kind: "sign",
    personId: "emp-012", who: "manager" }),
  ev("dseed-23", st(EMP_012, "2026-09-05"), { kind: "sign",
    personId: "emp-012", who: "employee" }),
];
