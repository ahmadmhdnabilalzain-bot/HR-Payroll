// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { meOf } from "../payrun/flow/view";
import type { Area, NavCtx } from "../nav/types";
import { missingNow, waitingCount } from "./work";

const OFFICE = ["hr", "gm"] as const;
const at = (...rest: string[]) => ({ section: "budgets" as const, rest });
const n = (v: number): number | null => v === 0 ? null : v;

const waiting = (c: NavCtx): number | null =>
  n(waitingCount(c.state, meOf(c.data, c.state)));
const missing = (c: NavCtx): number | null =>
  n(missingNow(c.data, c.state));

/**
 * Budgets: the company's budget by cost centre and account, signed off
 * by a second person, and the budget against the actuals the ledger
 * holds. The counts are this module's own numbers (what waits for this
 * person, and variance lines with no reason); none of these ids is a
 * decision in the approvals inbox, so "Waiting for a decision" never
 * moves. All three sit under Reports, Finance, for HR and the General
 * manager; the IT manager is turned away (`noIt`). The hiring budget is
 * a separate thing and is not changed here.
 */
export const AREAS: readonly Area[] = [
  { id: "budgets.plan", section: "reports", group: "finance",
    label: { en: "Budgets", ar: "الميزانيات" }, status: "live",
    archetype: "custom", roles: OFFICE, noIt: true, route: at("plan"),
    blurb: "The company budget by cost centre and account.",
    keywords: "budget budgets plan cost centre department account month " +
      "year version draft sign off finance" },
  { id: "budgets.actual", section: "reports", group: "finance",
    label: { en: "Budget against actual", ar: "الميزانية مقابل الفعلي" },
    status: "live", archetype: "custom", roles: OFFICE, noIt: true,
    route: at("actual"), count: missing,
    blurb: "What was budgeted, what the ledger holds, and why they differ.",
    keywords: "budget against actual variance favourable adverse " +
      "forecast reason missing cost centre ledger year to date" },
  { id: "budgets.approval", section: "reports", group: "finance",
    label: { en: "Budget sign-off", ar: "توقيع الميزانية" },
    status: "live", archetype: "custom", roles: OFFICE, noIt: true,
    route: at("approval"), count: waiting,
    blurb: "Budgets and variance reasons waiting for a second person.",
    keywords: "budget sign off decline reason threshold second person " +
      "maker checker" },
];
