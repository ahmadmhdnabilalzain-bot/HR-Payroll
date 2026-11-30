import {
  EXPENSE_CLAIM_RULE,
  EXPENSE_PAID_RULE,
  expensePaidEvent,
  type ClaimPosting,
  type MapOverrides,
} from "./expense-map";
import type { PostingEventInput, PostingRule } from "./rules";

/**
 * The expense claim posting events of the API ledger (LEDGER 24bn, the
 * spec note 2026-11-29-expense-map-api-note.md). The journal is the web
 * demo's, account for account: a claim signed off posts Dr the coded
 * expense account (net), Dr 1415 (only the VAT entered), Cr 2130; a
 * claim repaid through the pay file posts Dr 2130, Cr 1090; a voided
 * claim reverses its journal. The rules read the bill terms (net, VAT,
 * gross) with the credit on 2130, exactly as the demo's rules do.
 */
export const EXPENSE_EVENTS = ["expense-claim", "expense-claim-void",
  "expense-paid"] as const;
export type ExpenseEvent = (typeof EXPENSE_EVENTS)[number];

/** The events whose rule reads the bill terms (a void has no rule). */
export const EXPENSE_RULE_EVENTS = ["expense-claim", "expense-paid"] as const;

export const isExpenseRuleEvent = (e: string): boolean =>
  (EXPENSE_RULE_EVENTS as readonly string[]).includes(e);

/** The shipped rules, version 1, built in like the pay rules. */
export const EXPENSE_BUILTIN_RULES: readonly PostingRule[] = [
  { ...EXPENSE_CLAIM_RULE, id: "expense-claim", event: "expense-claim" },
  { ...EXPENSE_PAID_RULE, id: "expense-paid", event: "expense-paid" },
];

/** The demo's claim posting, under the API's own event name. */
export function claimEventOf(p: ClaimPosting): PostingEventInput {
  return { event: "expense-claim", groups: p.event.groups };
}

/** A repayment of claims worth `total` fils, 2130 cleared to 1090. */
export function paidEventOf(total: bigint): PostingEventInput {
  return { event: "expense-paid", groups: expensePaidEvent(total).groups };
}

/** One balanced sample per rule event, for the rule dry run. */
export const SAMPLE_EXPENSE_EVENTS: Record<ExpenseEvent, PostingEventInput> = {
  "expense-claim": { event: "expense-claim", groups: [
    { department: null, headcount: 1, account: "6610", taxCode: "UND",
      terms: { "bill.net": 100_000n, "bill.vat": 5_000n,
        "bill.gross": 105_000n } },
    { department: null, headcount: 1, account: "6260", taxCode: null,
      terms: { "bill.net": 20_000n, "bill.vat": 0n,
        "bill.gross": 20_000n } }] },
  "expense-claim-void": { event: "expense-claim-void", groups: [] },
  "expense-paid": paidEventOf(125_000n),
};

/* ------------------------------------------------------------------ *
 * Per-group accounts: one expense account for a group of categories.
 * ------------------------------------------------------------------ */

export interface ExpenseGroupDef {
  code: string;
  en: string;
  /** NEEDS NATIVE REVIEW: authored by Claude, not read by a native. */
  ar: string;
  /** The map's category codes of the group, in the map's order. */
  categories: readonly string[];
}

/**
 * The groups of the shipped categories. A group has no account of its
 * own until the company sets one: every category then keeps the account
 * the map starts it on, so the default story is the demo's. Every
 * shipped category sits in exactly one group (a test holds that).
 */
export const EXPENSE_GROUPS: readonly ExpenseGroupDef[] = [
  { code: "travel", en: "Travel", ar: "السفر",
    categories: ["flights", "hotel", "taxi", "per-diem", "meals"] },
  { code: "vehicle", en: "Vehicle costs", ar: "تكاليف المركبات",
    categories: ["parking", "tolls", "fuel", "mileage"] },
  { code: "hospitality", en: "Hospitality and welfare",
    ar: "الضيافة ورعاية الموظفين",
    categories: ["client-entertainment", "client-gifts", "staff-welfare",
      "memberships"] },
  { code: "office-it", en: "Office and IT", ar: "المكتب والتقنية",
    categories: ["mobile-internet", "office-supplies", "software",
      "small-it", "postage-courier"] },
  { code: "people-costs", en: "People costs", ar: "تكاليف الموظفين",
    categories: ["training", "medical", "visa-id"] },
  { code: "government", en: "Government fees", ar: "الرسوم الحكومية",
    categories: ["gov-fees"] },
  { code: "other", en: "Other", ar: "أخرى", categories: ["other"] },
];

export const isExpenseGroup = (code: string): boolean =>
  EXPENSE_GROUPS.some((g) => g.code === code);

/** The group a shipped category sits in, or null (a company's own). */
export const groupOfCategory = (code: string): string | null =>
  EXPENSE_GROUPS.find((g) => g.categories.includes(code))?.code ?? null;

/**
 * Folds the company's group accounts into its category overrides. A
 * category's own override wins over its group's account, and a group
 * with no account leaves its categories on the map's account. Pure.
 */
export function withGroupAccounts(groups: Readonly<Record<string, string>>,
  overrides: MapOverrides = {}): MapOverrides {
  const out: Record<string, MapOverrides[string]> = { ...overrides };
  for (const g of EXPENSE_GROUPS) {
    const account = groups[g.code];
    if (account === undefined) continue;
    for (const c of g.categories) {
      const key = `map.${c}.account`;
      if (!Object.hasOwn(overrides, key)) out[key] = account;
    }
  }
  return out;
}
