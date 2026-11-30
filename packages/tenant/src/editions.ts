/**
 * Editions and product groups (commercial-modules contract, section 5,
 * LEDGER 24dl). The product is rented as an EDITION: a list of PRODUCT
 * GROUPS on top of the base platform every edition gets. A group is a
 * set of modules sold and switched together. All of it is DATA: a pack
 * lists groups, `modulesFor` turns them into module switches, and
 * `groupProblems` refuses a group whose hard needs are missing, in
 * plain words. No prices here or anywhere in the product; the product
 * name itself comes only from apps/web/src/brand.ts (an edition holds
 * just the suffix that follows it).
 */

export const GROUP_IDS = ["hr", "payroll", "finance", "sales", "inventory",
  "procurement"] as const;
export type GroupId = (typeof GROUP_IDS)[number];

export interface ProductGroup {
  id: GroupId;
  /** The plain name used in messages and on the Modules page. */
  name: string;
  /** Groups that must be present (hard needs). */
  needs: readonly GroupId[];
  /** Module ids switched with the group. `hr` is the rest: see
   * `PLATFORM_IDS` and `modulesFor`. */
  modules: readonly string[];
  /** What the group gives when a soft partner is missing. */
  note: string;
}

export const GROUPS: readonly ProductGroup[] = [
  { id: "hr", name: "HR", needs: [], modules: [],
    note: "People, leave, time, hiring, performance, papers and the rest " +
      "of the people modules." },
  { id: "payroll", name: "Payroll", needs: ["hr"],
    modules: ["pay", "pay-gate", "pay-more", "pay-sandbox",
      "pay-variable", "sales-commission", "payrun", "otherpay",
      "commissions", "intel-pay"],
    note: "Pay runs, payslips, salary files and settlements. They post to " +
      "Finance when Finance is present." },
  { id: "finance", name: "Finance", needs: [],
    modules: ["ledger", "payables", "recon", "setup-erp", "budgets",
      "assets"],
    note: "The books, supplier bills, bank reconciliation, budgets and " +
      "fixed assets." },
  { id: "sales", name: "Sales", needs: ["finance"],
    modules: ["crm", "sales"],
    note: "The CRM pipeline and sales invoicing, rented as one." },
  { id: "inventory", name: "Inventory", needs: [], modules: ["stock"],
    note: "Stock counts and movements; valuation and journals when " +
      "Finance is present." },
  { id: "procurement", name: "Procurement", needs: ["finance"],
    modules: ["purchase"],
    note: "Requisitions, orders, receipts and the supplier bill handoff; " +
      "receives into Inventory when present." },
];

/** Modules every edition has (never switched by a group). */
export const PLATFORM_IDS: readonly string[] = ["shell", "nav", "home",
  "session", "setup", "setup-access", "setup-auditor", "setup-more",
  "setup-privacy", "setup-rule-change", "setup-rules", "setup-structure",
  "audit", "messages", "tasks", "item", "me", "me-policies", "asks",
  "docs", "docread", "ops", "reports", "reports-ask", "reports-checks",
  "reports-cost", "reports-inspection", "reports-planning", "intel",
  "intel-governance", "intel-ops", "desk", "modules", "gexport"];

export interface Edition {
  id: string;
  /** Shown after the product name, e.g. "One" in "MubinFlow One". */
  suffix: string;
  groups: readonly GroupId[];
}

export const EDITIONS: readonly Edition[] = [
  { id: "one", suffix: "One", groups: GROUP_IDS },
  { id: "hr", suffix: "HR", groups: ["hr"] },
  { id: "hr-payroll", suffix: "HR and Payroll", groups: ["hr", "payroll"] },
  { id: "finance", suffix: "Finance", groups: ["finance"] },
  { id: "sales", suffix: "Sales", groups: ["finance", "sales"] },
  { id: "inventory", suffix: "Inventory", groups: ["inventory"] },
  { id: "procurement", suffix: "Procurement",
    groups: ["finance", "procurement"] },
];

export const groupById = (id: string): ProductGroup | undefined =>
  GROUPS.find((g) => g.id === id);

export interface GroupProblem {
  group: string;
  message: string;
}

/** Plain-language problems in a list of groups ('Sales needs Finance'). */
export function groupProblems(groups: readonly string[]): GroupProblem[] {
  const out: GroupProblem[] = [];
  for (const id of groups) {
    const g = groupById(id);
    if (g === undefined) {
      out.push({ group: id, message: `"${id}" is not a product group` });
      continue;
    }
    for (const n of g.needs) {
      if (!groups.includes(n)) out.push({ group: id,
        message: `${g.name} needs ${groupById(n)?.name ?? n}` });
    }
  }
  return out;
}

/** Every group that must come with these (closure over `needs`). */
export function withNeeds(groups: readonly string[]): GroupId[] {
  const out = new Set<GroupId>();
  const add = (id: string): void => {
    const g = groupById(id);
    if (g === undefined || out.has(g.id)) return;
    out.add(g.id);
    g.needs.forEach(add);
  };
  groups.forEach(add);
  return GROUP_IDS.filter((id) => out.has(id));
}

/** The group a module belongs to; `hr` for any module that is neither
 * platform nor named by another group. */
export function groupOfModule(id: string): GroupId | null {
  if (PLATFORM_IDS.includes(id)) return null;
  for (const g of GROUPS) if (g.modules.includes(id)) return g.id;
  return "hr";
}

/**
 * The module switches for a list of groups, over the module ids that
 * exist (real ones plus stubs). Platform modules are left out: they are
 * never switched. A module of a group not listed is `false`.
 */
export function modulesFor(groups: readonly string[],
  knownIds: readonly string[]): Record<string, boolean> {
  const out: Record<string, boolean> = {};
  for (const id of knownIds) {
    const g = groupOfModule(id);
    if (g !== null) out[id] = groups.includes(g);
  }
  return out;
}

/** The pack `modules` patch for these groups (`enabled` only). */
export function modulesPatch(groups: readonly string[],
  knownIds: readonly string[]) {
  return Object.fromEntries(Object.entries(modulesFor(groups, knownIds))
    .map(([id, enabled]) => [id, { enabled, flags: {}, settings: {} }]));
}
