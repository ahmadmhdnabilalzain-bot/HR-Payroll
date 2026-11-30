import { addMonthsClamped, billPeriod } from "@payroll/engine";
import type { Bill, Contract, SubsState } from "./model";
import { docNo } from "./model";
import { TEMPLATE_PLANS } from "./templates";

/**
 * Opening history for the demo: seventeen fictional contracts, with the
 * cycles already billed before the demo's window. Nothing here has a
 * Sales invoice behind it, so nothing posts to the books and no headline
 * figure of the default story moves. The two contracts with a cycle due
 * on the demo's day are billed by a person, in the billing run.
 */
interface Row {
  planKey: string;
  name: string;
  start: string;
  term: number;
  /** Cycles billed before the window. */
  billed: number;
  state?: "paused" | "cancelled";
  from?: string;
  note?: string;
}

const ROWS: readonly Row[] = [
  { planKey: "tpl-gym-gold-m", name: "Desert Rose Trading",
    start: "2026-03-01", term: 12, billed: 7 },
  { planKey: "tpl-software-business-a", name: "Falcon Logistics LLC",
    start: "2026-01-15", term: 24, billed: 1 },
  { planKey: "tpl-insurance-renewal-fleet-a",
    name: "Sandstone Foods LLC", start: "2025-11-15", term: 12, billed: 1 },
  { planKey: "tpl-facilities-clean-q", name: "Corniche Towers Owners",
    start: "2026-01-01", term: 12, billed: 3 },
  { planKey: "tpl-gym-silver-m", name: "Blue Dune Cafe",
    start: "2025-11-01", term: 12, billed: 9, state: "cancelled",
    from: "2026-08-12", note: "Moved premises" },
  { planKey: "tpl-software-team-m", name: "Oasis Pharmacy",
    start: "2026-06-01", term: 12, billed: 4, state: "paused",
    from: "2026-10-10" },
  { planKey: "tpl-insurance-renewal-medical-q",
    name: "Marina Bay Dental Clinic", start: "2026-02-01", term: 12,
    billed: 3 },
  { planKey: "tpl-facilities-maint-m", name: "Al Wasl Properties",
    start: "2026-04-01", term: 12, billed: 7 },
  { planKey: "tpl-gym-gold-a", name: "Jumeirah Fit Studio",
    start: "2025-11-25", term: 12, billed: 1 },
  { planKey: "tpl-software-enterprise-a", name: "Nakheel Courier Co",
    start: "2025-09-01", term: 36, billed: 2 },
  { planKey: "tpl-software-team-m", name: "Sahara Print House",
    start: "2025-08-01", term: 12, billed: 11, state: "cancelled",
    from: "2026-06-20", note: "Switched provider" },
  { planKey: "tpl-gym-silver-m", name: "Khor Fakkan Sports Club",
    start: "2025-04-10", term: 36, billed: -1 },
  { planKey: "tpl-facilities-maint-m", name: "Sharjah Heights Tower",
    start: "2025-05-05", term: 24, billed: -1 },
  { planKey: "tpl-insurance-renewal-property-a",
    name: "Al Ain Date Farms", start: "2025-06-18", term: 24, billed: -1 },
  { planKey: "tpl-facilities-secure-a", name: "Ajman Marina Residences",
    start: "2025-03-12", term: 36, billed: -1 },
  { planKey: "tpl-software-team-m", name: "Creek Harbour Dental",
    start: "2025-07-01", term: 24, billed: -1 },
  { planKey: "tpl-facilities-clean-q", name: "Fujairah Port Offices",
    start: "2025-02-15", term: 36, billed: -1 },
];

const DEMO_DAY = "2026-10-27";
const MONTHS = { monthly: 1, quarterly: 3, annual: 12 } as const;
/** Cycles that started before the demo's day. */
function autoBilled(start: string, cycle: keyof typeof MONTHS): number {
  let k = 0;
  while (addMonthsClamped(start, (k + 1) * MONTHS[cycle]) < DEMO_DAY) k++;
  return k + 1;
}

const BY = "system";
const ON = "2026-10-01";

function build(): { contracts: Contract[]; bills: Bill[] } {
  const contracts: Contract[] = [];
  const bills: Bill[] = [];
  let b = 1;
  ROWS.forEach((r, n) => {
    const plan = TEMPLATE_PLANS.find((x) => x.id === r.planKey)!;
    const id = `sub-${n + 1}`;
    const end = addMonthsClamped(r.start, r.term);
    let cur: Contract["cur"] = null;
    // billed -1: long-running, billed up to the day before the demo's day.
    const upTo = r.billed >= 0 ? r.billed : autoBilled(r.start, plan.cycle);
    for (let k = 0; k < upTo; k++) {
      const per = billPeriod(r.start, plan.cycle, plan.price, k, end)!;
      cur = { from: per.from, to: per.to, price: plan.price };
      bills.push({ id: docNo("BL", b++), contractId: id, kind: "cycle",
        from: per.from, to: per.to, gross: per.net, applied: 0,
        net: per.net, invoiceId: null, opening: true, by: BY, on: ON });
    }
    contracts.push({ id, ref: docNo("SUB", n + 1),
      party: { id: null, name: r.name }, planId: plan.id,
      planName: plan.name, planNameAr: plan.nameAr,
      taxCode: plan.taxCode, templateId: plan.templateId,
      cycle: plan.cycle, price: plan.price, start: r.start,
      anchor: r.start, k: upTo, endDate: end, termMonths: r.term, cur,
      credit: 0, state: r.state ?? "active",
      pauses: r.state === "paused" ? [{ from: r.from!, to: null, by: BY }]
        : [], changes: [], renewals: 0,
      cancel: r.state === "cancelled" ? { date: r.from!,
        reason: r.note ?? "", by: BY } : null,
      note: "", opening: true, by: BY, on: ON });
  });
  return { contracts, bills };
}

const SEEDED = build();

export const SEED_BILL_COUNT = SEEDED.bills.length;
export const SEED_CONTRACT_COUNT = SEEDED.contracts.length;

export const SUBS_INITIAL: SubsState = {
  contracts: SEEDED.contracts, bills: SEEDED.bills, recs: [], runs: [],
  plans: [],
  next: { contract: SEEDED.contracts.length + 1,
    bill: SEEDED.bills.length + 1, run: 1, change: 1, plan: 1 },
};
