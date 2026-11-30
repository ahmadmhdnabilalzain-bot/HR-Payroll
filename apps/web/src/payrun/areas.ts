// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../nav/types";
import { runView } from "./flow/view";

/**
 * The Finance step of the pay run has its own page: the totals and the
 * chain, no one's pay line. It is a separate area from the run's steps
 * (which show each person's pay and open for HR and the General
 * Manager only), so the Finance officer seat can open it through its
 * grant (nav/seats.ts, LEDGER 24bf). The count is the step waiting for
 * a Finance seat only; it is not an approvals inbox item.
 */
export const AREAS: readonly Area[] = [
  { id: "pay.check", section: "pay", group: "month",
    label: { en: "Finance check", ar: "مراجعة المالية" }, status: "live",
    archetype: "custom", roles: ["hr", "gm"], noIt: true,
    route: { section: "pay-run", rest: ["check"] },
    count: (c) => {
      const v = runView(c.data, c.state);
      return v.seat === "finance" && v.financeWaiting && !v.signedOff &&
        v.flow.check === null ? 1 : null;
    },
    keywords: "finance check pay run second person chain sign off " +
      "maker checker" },
  { id: "pay.runcorr", section: "pay", group: "month",
    label: { en: "Run corrections", ar: "تصحيحات الكشف" }, status: "live",
    archetype: "custom", roles: ["hr", "gm"], noIt: true,
    route: { section: "pay-run", rest: ["run-corrections"] },
    count: (c) => c.state.payCorr.items.filter((x) =>
      x.status === "draft").length || null,
    keywords: "correction signed off run rectification deduction carried " +
      "no recall mistake overtime owed back" },
];
