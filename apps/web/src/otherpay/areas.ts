// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { meOf } from "../payrun/flow/view";
import type { Area } from "../nav/types";
import { waitingFor } from "./work";

/**
 * One page family in Pay: the list, the form and a payment's page. The
 * count is what waits for this person (their own number); it is not a
 * decision in the approvals inbox, so "Waiting for a decision" never
 * moves. The Finance officer seat joins through its grant
 * (nav/seats.ts, LEDGER 24bf).
 */
export const AREAS: readonly Area[] = [
  { id: "otherpay.list", section: "pay", group: "month",
    label: { en: "Other payments", ar: "دفعات أخرى" }, status: "live",
    archetype: "custom", roles: ["hr", "gm"], noIt: true,
    route: { section: "otherpay", rest: [] },
    count: (c) => {
      const n = waitingFor(c.state, meOf(c.data, c.state)).length;
      return n === 0 ? null : n;
    },
    keywords: "other payments bonus commission reimbursement " +
      "rectification not a payroll second payment extra pay sign off" },
];
