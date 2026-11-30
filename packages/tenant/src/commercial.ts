import { defineManifest, type ModuleManifest } from "./registry";

/**
 * The commercial modules (docs/specs/2026-11-30-commercial-modules-
 * contract.md, sections 1 and 2): sold one by one, off in the sample
 * company. This is the ONE array every module-removal test, the Setup
 * "Modules" page and the pack tools read. When a module is built and
 * merged (crm, purchase, sales, stock, assets, budgets) its own
 * `module.ts` takes over from the stub here: nothing else changes,
 * because the id stays in this list.
 */
export const COMMERCIAL_IDS = ["crm", "sales", "purchase", "stock",
  "assets", "budgets"] as const;
export type CommercialId = (typeof COMMERCIAL_IDS)[number];

/** `sectors: []` means "off unless a pack or Setup switches it on". */
const OFF = [] as const;

/**
 * Manifest stubs, for the modules not merged yet (and for pack tools
 * that run without the web app). `requires` lists HARD needs only
 * (contract rule 9): crm needs nothing as a module (the Sales group
 * rents it with sales); sales, assets and budgets need the ledger;
 * purchase needs payables; stock needs nothing (section 5: Inventory
 * works alone, journals only with Finance).
 */
export const COMMERCIAL_STUBS: readonly ModuleManifest[] = [
  defineManifest({ id: "crm", title: "CRM and sales pipeline",
    sectors: OFF }),
  defineManifest({ id: "sales", title: "Sales invoicing and customers",
    requires: ["ledger"], sectors: OFF }),
  defineManifest({ id: "purchase", title: "Purchasing",
    requires: ["payables"], sectors: OFF }),
  defineManifest({ id: "stock", title: "Stock", sectors: OFF }),
  defineManifest({ id: "assets", title: "Fixed assets",
    requires: ["ledger"], sectors: OFF }),
  defineManifest({ id: "budgets", title: "Budgets",
    requires: ["ledger"], sectors: OFF }),
];

/** A soft link between two modules: reached through a port with a
 * fallback (contract rule 3). `effect` is the plain consequence when
 * `other` is off. */
export interface CommercialPort {
  module: CommercialId;
  other: string;
  effect: string;
}

export const COMMERCIAL_PORTS: readonly CommercialPort[] = [
  { module: "sales", other: "stock",
    effect: "Quote and invoice lines are not checked against stock." },
  { module: "sales", other: "crm",
    effect: "Customers are created by hand, not from won deals." },
  { module: "crm", other: "sales",
    effect: "A won deal cannot create a customer or an invoice draft; " +
      "the quote stays in the pipeline." },
  { module: "purchase", other: "stock",
    effect: "A goods receipt is recorded without a stock movement." },
  { module: "stock", other: "purchase",
    effect: "Stock comes in by manual movement, not from receipts." },
];

/** The stubs for these ids only (a pack tool may ask for a subset). */
export function stubsFor(ids: readonly string[]): ModuleManifest[] {
  return COMMERCIAL_STUBS.filter((m) => ids.includes(m.id));
}
