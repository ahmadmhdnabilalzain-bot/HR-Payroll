/**
 * The item page's responsibility rows for governance items (read by
 * wpf-signing.ts). A payroll check is HR's; the GM is told. A step-up
 * request waits on the other of HR and the GM, so the table row names
 * the GM and informs HR. Kept apart from the rules so the signing table
 * can import it without a cycle.
 */
export const GOV_ITEM_OWNERS = [
  { item: "gov-payroll-check", label: "Payroll check needing a look",
    owner: "hr" as const, informed: ["gm" as const], slaDays: 5 },
  { item: "gov-step-up", label: "Step-up request",
    owner: "gm" as const, informed: ["hr" as const], slaDays: 1 },
];
