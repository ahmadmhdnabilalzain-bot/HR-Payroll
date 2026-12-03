/**
 * The product's modules as the website presents them. Names and copy
 * live in the dictionaries; this file holds order, grouping and the
 * evidence in the repository (see docs/MODULES.md).
 */
export const GROUPS = ["people", "pay", "finance", "commercial", "platform"] as const;
export type GroupId = (typeof GROUPS)[number];

export const MODULES = [
  { id: "people", group: "people", evidence: ["apps/web/src/people", "apps/web/src/peopleterms", "apps/web/src/emirati", "packages/api/src/people"] },
  { id: "documents", group: "people", evidence: ["apps/web/src/docs", "apps/web/src/docgaps", "apps/web/src/mailmerge", "packages/api/src/documents", "packages/api/src/letters"] },
  { id: "leave", group: "people", evidence: ["apps/web/src/timeoff", "apps/web/src/clock", "apps/web/src/shifts", "apps/web/src/wfhagent", "packages/api/src/leave", "packages/api/src/time"] },
  { id: "hiring", group: "people", evidence: ["apps/web/src/recruiting", "apps/web/src/postings", "packages/api/src/hiring", "packages/api/src/onboarding"] },
  { id: "exits", group: "people", evidence: ["apps/web/src/resign", "apps/web/src/exitdocs", "packages/api/src/exits", "packages/engine/src/settlement.ts"] },
  { id: "performance", group: "people", evidence: ["apps/web/src/okr", "apps/web/src/review360", "apps/web/src/engage", "apps/web/src/learning", "packages/api/src/goals"] },
  { id: "payroll", group: "pay", evidence: ["apps/web/src/payrun", "apps/web/src/pay", "apps/web/src/otherpay", "packages/api/src/payroll", "packages/engine/src/payroll"] },
  { id: "salaryfile", group: "pay", evidence: ["packages/wps", "apps/web/src/bankchan"] },
  { id: "expenses", group: "pay", evidence: ["apps/web/src/exppolicy", "apps/web/src/airticket", "packages/api/src/expenses", "packages/api/src/receipts"] },
  { id: "books", group: "finance", evidence: ["apps/web/src/ledger", "apps/web/src/books", "apps/web/src/budgets", "apps/web/src/assets", "apps/web/src/entities", "packages/api/src/ledger"] },
  { id: "payables", group: "finance", evidence: ["apps/web/src/payables", "apps/web/src/recon", "apps/web/src/bankfeed", "packages/api/src/payables"] },
  { id: "tax", group: "finance", evidence: ["apps/web/src/taxreturns", "apps/web/src/einvoice", "packages/engine/src/tax", "packages/engine/src/vat"] },
  { id: "sales", group: "commercial", evidence: ["apps/web/src/crm", "apps/web/src/sales", "packages/api/src/crm"] },
  { id: "inventory", group: "commercial", evidence: ["apps/web/src/stock"] },
  { id: "procurement", group: "commercial", evidence: ["apps/web/src/purchase", "packages/engine/src/purchase"] },
  { id: "projects", group: "commercial", evidence: ["apps/web/src/billing", "apps/web/src/labour", "apps/web/src/tempstaff"] },
  { id: "requests", group: "platform", evidence: ["apps/web/src/asks", "apps/web/src/tasks", "apps/web/src/messages", "apps/web/src/intranet", "packages/api/src/tasks", "packages/api/src/approvals"] },
  { id: "reports", group: "platform", evidence: ["apps/web/src/reports", "apps/web/src/intel", "apps/web/src/schedule"] },
  { id: "access", group: "platform", evidence: ["apps/web/src/audit", "apps/web/src/second-step", "apps/web/src/setup", "packages/api/src/audit", "packages/api/src/crypto"] },
  { id: "integrations", group: "platform", evidence: ["apps/web/src/calsync", "apps/web/src/connectors", "apps/web/src/dataimport", "packages/api/src/sso", "packages/api/src/webhooks", "packages/api/src/apikeys"] },
  { id: "operations", group: "platform", evidence: ["apps/web/src/fleet", "apps/web/src/it", "apps/web/src/pro", "packages/api/src/pro"] },
  { id: "mobile", group: "platform", evidence: ["apps/mobile"] },
  { id: "assistant", group: "platform", evidence: ["apps/web/src/assist", "packages/ai", "packages/mcp"] },
] as const satisfies readonly { id: string; group: GroupId; evidence: readonly string[] }[];

export type ModuleId = (typeof MODULES)[number]["id"];

export const modulesIn = (group: GroupId) => MODULES.filter((m) => m.group === group);
