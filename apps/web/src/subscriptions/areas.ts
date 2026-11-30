// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../nav/types";

const OFFICE = ["hr", "gm"] as const;
const at = (...rest: string[]) =>
  ({ section: "subscriptions" as const, rest });

/**
 * Subscriptions and recurring billing, in Reports under "Finance links":
 * the overview with the insight tiles, contracts, billing and revenue,
 * renewals, plans and templates, and the customer statement. HR and the
 * General manager open them; a finance seat joins through nav/seats.ts.
 * The IT manager is turned away at the route (no pay, no amounts).
 */
export const AREAS: readonly Area[] = [
  { id: "subscriptions.overview", section: "reports", group: "finance",
    label: { en: "Subscriptions", ar: "الاشتراكات" }, status: "live",
    archetype: "custom", roles: OFFICE, noIt: true, route: at(),
    blurb: "Recurring revenue, churn and what is due this month.",
    keywords: "subscription subscriptions recurring billing mrr arr churn " +
      "membership contract renewal insight" },
  { id: "subscriptions.contracts", section: "reports", group: "finance",
    label: { en: "Subscription contracts", ar: "عقود الاشتراك" },
    status: "live", archetype: "custom", roles: OFFICE, noIt: true,
    route: at("contracts"),
    blurb: "Customer contracts: start, pause, change plan or cancel.",
    keywords: "contract contracts subscription plan pause resume cancel " +
      "upgrade downgrade pro rata customer member policy" },
  { id: "subscriptions.billing", section: "reports", group: "finance",
    label: { en: "Recurring billing", ar: "الفوترة الدورية" },
    status: "live", archetype: "custom", roles: OFFICE, noIt: true,
    route: at("billing"),
    blurb: "Draft invoices for cycles due, and revenue earned over the term.",
    keywords: "billing run draft invoice recurring cycle monthly " +
      "quarterly annual deferred revenue recognise spread vat" },
  { id: "subscriptions.renewals", section: "reports", group: "finance",
    label: { en: "Subscription renewals", ar: "تجديد الاشتراكات" },
    status: "live", archetype: "custom", roles: OFFICE, noIt: true,
    route: at("renewals"),
    blurb: "Terms ending soon, with a reminder a month before.",
    keywords: "renewal renewals expiry expire reminder term ending " +
      "contract subscription insurance policy" },
  { id: "subscriptions.plans", section: "reports", group: "finance",
    label: { en: "Plans and templates", ar: "الباقات والقوالب" },
    status: "live", archetype: "custom", roles: OFFICE, noIt: true,
    route: at("plans"),
    blurb: "Plans by industry template: gym, software, insurance, facilities.",
    keywords: "plan plans template templates gym software insurance " +
      "facilities price cycle industry" },
  { id: "subscriptions.statements", section: "reports", group: "finance",
    label: { en: "Customer statements", ar: "كشوف حساب العملاء" },
    status: "live", archetype: "custom", roles: OFFICE, noIt: true,
    route: at("statements"),
    blurb: "What each subscriber was billed, paid and still owes.",
    keywords: "statement statements customer account billed paid owes " +
      "subscription balance" },
];
