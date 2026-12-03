/**
 * The product"s modules as the website presents them. Names and copy
 * live in the dictionaries; this file holds order, grouping and the
 * evidence in the repository (see docs/MODULES.md). `state` is an
 * internal record of the build and is never shown to visitors.
 */
export const GROUPS = ["people", "pay", "finance", "commercial", "platform"] as const;
export type GroupId = (typeof GROUPS)[number];

export const MODULES = [
  { id: "people", worksWith: ["documents", "hiring", "payroll"], group: "people", state: "Built", evidence: ["apps/web/src/people", "apps/web/src/peopleterms", "apps/web/src/emirati", "packages/api/src/people"] },
  { id: "documents", worksWith: ["people", "exits", "requests"], group: "people", state: "Built", evidence: ["apps/web/src/docs", "apps/web/src/docgaps", "apps/web/src/mailmerge", "packages/api/src/documents", "packages/api/src/letters"] },
  { id: "leave", worksWith: ["payroll", "mobile", "integrations"], group: "people", state: "Built; live device readers not yet connected", evidence: ["apps/web/src/timeoff", "apps/web/src/clock", "apps/web/src/shifts", "apps/web/src/wfhagent", "packages/api/src/leave", "packages/api/src/time"] },
  { id: "hiring", worksWith: ["people", "requests"], group: "people", state: "Built", evidence: ["apps/web/src/recruiting", "apps/web/src/postings", "packages/api/src/hiring", "packages/api/src/onboarding"] },
  { id: "exits", worksWith: ["payroll", "documents", "access"], group: "people", state: "Built", evidence: ["apps/web/src/resign", "apps/web/src/exitdocs", "packages/api/src/exits", "packages/engine/src/settlement.ts"] },
  { id: "performance", worksWith: [], group: "people", state: "Objectives built; the rest runs in the demo only", evidence: ["apps/web/src/okr", "apps/web/src/review360", "apps/web/src/engage", "apps/web/src/learning", "packages/api/src/goals"] },
  { id: "payroll", worksWith: ["leave", "salaryfile", "books"], group: "pay", state: "Built", evidence: ["apps/web/src/payrun", "apps/web/src/pay", "apps/web/src/otherpay", "packages/api/src/payroll", "packages/engine/src/payroll"] },
  { id: "salaryfile", worksWith: ["payroll", "people"], group: "pay", state: "Salary file built; direct bank payment planned", evidence: ["packages/wps", "apps/web/src/bankchan"] },
  { id: "expenses", worksWith: ["payroll", "requests", "books"], group: "pay", state: "Expenses built; air tickets run in the demo only", evidence: ["apps/web/src/exppolicy", "apps/web/src/airticket", "packages/api/src/expenses", "packages/api/src/receipts"] },
  { id: "books", worksWith: ["payroll", "payables", "tax"], group: "finance", state: "Ledger built; the rest runs in the demo only", evidence: ["apps/web/src/ledger", "apps/web/src/books", "apps/web/src/budgets", "apps/web/src/assets", "apps/web/src/entities", "packages/api/src/ledger"] },
  { id: "payables", worksWith: ["procurement", "books"], group: "finance", state: "Payables built; reconciliation in the demo; bank feeds partly", evidence: ["apps/web/src/payables", "apps/web/src/recon", "apps/web/src/bankfeed", "packages/api/src/payables"] },
  { id: "tax", worksWith: ["books", "sales"], group: "finance", state: "Runs in the demo only; e-invoicing partly built", evidence: ["apps/web/src/taxreturns", "apps/web/src/einvoice", "packages/engine/src/tax", "packages/engine/src/vat"] },
  { id: "sales", worksWith: ["books", "tax"], group: "commercial", state: "CRM built; invoicing runs in the demo only", evidence: ["apps/web/src/crm", "apps/web/src/sales", "packages/api/src/crm"] },
  { id: "inventory", worksWith: ["procurement"], group: "commercial", state: "Runs in the demo only", evidence: ["apps/web/src/stock"] },
  { id: "procurement", worksWith: ["inventory", "payables"], group: "commercial", state: "Runs in the demo only", evidence: ["apps/web/src/purchase", "packages/engine/src/purchase"] },
  { id: "projects", worksWith: ["books"], group: "commercial", state: "Runs in the demo only", evidence: ["apps/web/src/billing", "apps/web/src/labour", "apps/web/src/tempstaff"] },
  { id: "requests", worksWith: ["documents", "expenses", "mobile"], group: "platform", state: "Built; intranet runs in the demo only", evidence: ["apps/web/src/asks", "apps/web/src/tasks", "apps/web/src/messages", "apps/web/src/intranet", "packages/api/src/tasks", "packages/api/src/approvals"] },
  { id: "reports", worksWith: ["payroll", "people"], group: "platform", state: "Runs in the demo only", evidence: ["apps/web/src/reports", "apps/web/src/intel", "apps/web/src/schedule"] },
  { id: "access", worksWith: ["people", "exits"], group: "platform", state: "Built", evidence: ["apps/web/src/audit", "apps/web/src/second-step", "apps/web/src/setup", "packages/api/src/audit", "packages/api/src/crypto"] },
  { id: "integrations", worksWith: ["people", "books", "leave"], group: "platform", state: "Built; outside providers not yet connected", evidence: ["apps/web/src/calsync", "apps/web/src/connectors", "apps/web/src/dataimport", "packages/api/src/sso", "packages/api/src/webhooks", "packages/api/src/apikeys"] },
  { id: "operations", worksWith: ["people"], group: "platform", state: "Runs in the demo only", evidence: ["apps/web/src/fleet", "apps/web/src/it", "apps/web/src/pro", "packages/api/src/pro"] },
  { id: "mobile", worksWith: ["leave", "payroll", "requests"], group: "platform", state: "Partly built; store release later", evidence: ["apps/mobile"] },
  { id: "assistant", worksWith: ["expenses", "reports"], group: "platform", state: "Partly built; runs on a demo model", evidence: ["apps/web/src/assist", "packages/ai", "packages/mcp"] },
] as const satisfies readonly { id: string; worksWith: readonly string[]; group: GroupId; state: string; evidence: readonly string[] }[];

export type ModuleId = (typeof MODULES)[number]["id"];

export const modulesIn = (group: GroupId) => MODULES.filter((m) => m.group === group);
