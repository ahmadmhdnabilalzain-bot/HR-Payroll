import type { Op, VerifyEvent } from "./model";

/**
 * A few fictional cases, shown only while the switch is on. Built as
 * ordinary events with negative numbers, so they can never be undone
 * and the live log starts at 1. Dates are before the demo's today.
 */
const HR = "emp-001";
const ev = (caseId: string, on: string, op: Op): VerifyEvent =>
  ({ seq: 0, caseId, by: HR, role: "hr", on, op });

const docs = (id: string, ids: string[], upTo: "requested" | "received" |
  "checked", on: string): VerifyEvent[] => ids.flatMap((d) =>
  (["requested", "received", "checked"] as const)
    .slice(0, ["requested", "received", "checked"].indexOf(upTo) + 1)
    .map((step) => ev(id, on, { k: "doc", docId: d, step })));

const consent = (id: string, on: string): VerifyEvent[] => [
  ev(id, on, { k: "consent", date: on, note: "Gave consent in writing " +
    "on the application form." }),
  ev(id, on, { k: "start" })];

const D1 = ["identity:0", "employment:0", "education:0"];
const D3 = ["identity:0", "reference:0"];

const RAW: readonly VerifyEvent[] = [
  ev("ver-s1", "2026-10-12", { k: "open", candidateId: "cand-004",
    checks: ["identity", "employment", "education"] }),
  ...consent("ver-s1", "2026-10-12"),
  ...docs("ver-s1", D1, "checked", "2026-10-14"),
  ev("ver-s1", "2026-10-15", { k: "send" }),
  ...["identity", "employment", "education"].map((check) =>
    ev("ver-s1", "2026-10-20", { k: "result", check })),
  ev("ver-s1", "2026-10-21", { k: "decide", verdict: "cleared",
    reason: "All three results are in and nothing needs attention." }),

  ev("ver-s2", "2026-10-22", { k: "open", candidateId: "cand-008",
    checks: ["identity", "criminal"] }),
  ...consent("ver-s2", "2026-10-22"),
  ev("ver-s2", "2026-10-23", { k: "doc", docId: "identity:0",
    step: "requested" }),
  ev("ver-s2", "2026-10-23", { k: "doc", docId: "criminal:0",
    step: "requested" }),
  ev("ver-s2", "2026-10-26", { k: "doc", docId: "identity:0",
    step: "received" }),

  ev("ver-s3", "2026-10-24", { k: "open", candidateId: "cand-005",
    checks: ["identity", "reference"] }),
  ...consent("ver-s3", "2026-10-24"),
  ...docs("ver-s3", D3, "received", "2026-10-27"),
  ev("ver-s3", "2026-10-28", { k: "send" }),
  ev("ver-s3", "2026-10-29", { k: "result", check: "identity" }),

  ev("ver-s4", "2026-10-28", { k: "open", candidateId: "cand-006",
    checks: ["identity", "employment"] }),

  ev("ver-s5", "2026-10-05", { k: "open", candidateId: "cand-007",
    checks: ["identity", "reference"] }),
  ...consent("ver-s5", "2026-10-05"),
  ...docs("ver-s5", D3, "checked", "2026-10-08"),
  ev("ver-s5", "2026-10-09", { k: "send" }),
  ...["identity", "reference"].map((check) =>
    ev("ver-s5", "2026-10-14", { k: "result", check })),
  ev("ver-s5", "2026-10-15", { k: "decide", verdict: "held",
    reason: "The employer letter and the reference do not agree on the " +
      "dates; held until HR has asked the candidate." }),
];

export const SEED_EVENTS: readonly VerifyEvent[] = RAW.map((e, i) =>
  ({ ...e, seq: -(i + 1) }));
