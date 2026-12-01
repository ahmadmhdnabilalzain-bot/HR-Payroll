import type { Localized } from "../demo/data/types";
import type { OpsSlice } from "../demo/intel-ops-state";
import type { Role } from "../demo/state";
import { GROUP_AREA_IDS } from "../entities/areaIds";
import { hiddenAreaIds } from "../intel/ops/ops-modules";
import { builderHiddenIds } from "../reports/builder/gate-on";
import type { BuilderSlice } from "../reports/builder/types";
import { supportViewerOf, type SupportState, type SupportViewer }
  from "./support-route-guard";

/**
 * SEATS (LEDGER 24m, daily-work map section 3). The registry keeps five
 * base roles; a seat is a base role plus permission GRANTS held on the
 * person's membership (finance spec 3.11: grants, not new roles). A
 * grant opens named areas and says which data comes with them. The
 * registry's role check (nav/registry.ts `roleAllows`) accepts the base
 * role OR a grant that lists the area.
 *
 * Rules every grant here follows:
 * - It opens areas by id; it never widens what an area shows. A grant
 *   never reaches an area in PERSON_PAY (one person's salary, payslip
 *   or pay lines): `pay` is "none" or "totals" (company totals and
 *   money owed by or to staff, never one person's salary).
 * - Who may assign it: the General manager, or HR with the General
 *   manager's sign-off; every assignment and removal is an audit entry.
 * - Insurer seats exist as data only: this company has no such staff and
 *   no area serves them yet, so they open nothing (status "data-only").
 *
 * Pure data and pure functions: tests read it without a screen.
 */

export type GrantId =
  | "finance_officer" | "accountant" | "pro_coordinator" | "office_admin"
  | "compliance_officer" | "fleet_manager" | "recruiter"
  | "branch_manager" | "auditor_readonly" | "chairman_readonly"
  | "agency_admin" | "claims_underwriting_staff"
  | "sales_manager" | "sales_rep" | "service_manager" | "service_agent";

export type GrantPay = "none" | "totals";

export interface Grant {
  id: GrantId;
  label: Localized;
  /** One line: the job this seat does. */
  job: string;
  /** Area ids (nav/areas) the grant opens. */
  areas: readonly string[];
  /** What the opened areas show, in plain words. */
  data: readonly string[];
  /** Pay it may see: never a person's salary or payslip. */
  pay: GrantPay;
  /** Who may assign it; HR needs the General manager's sign-off. */
  assignedBy: readonly ("gm" | "hr")[];
  hrNeedsGmSignOff: boolean;
  /** Seats that may not be held together (separation of duties). */
  excludes: readonly GrantId[];
  /** True: reads only; no action on any page it opens. */
  readOnly: boolean;
  /** "demo": has a signed-in person; "data-only": defined, no screen. */
  status: "demo" | "data-only";
  /** The base role the seat is held on. */
  baseRole: Role;
}

// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
const label = (en: string, ar: string): Localized => ({ en, ar });

export const GRANTS: readonly Grant[] = [
  { id: "finance_officer", label: label("Finance officer", "مسؤول المالية"),
    job: "Pays claims, reconciles the bank, posts and exports the journal, " +
      "watches cost against budget.",
    areas: ["pay.expenses", "pay.recon", "reports.recon", "pay.fines",
      "pay.loans", "pay.gratuity-provision", "reports.gratuity-liability",
      "ip.liability", "ip.recurring",
      "reports.journal", "reports.cost-budget", "reports.forecast",
      "reports.loans", "people.centres", "setup.gl", "setup.erp",
      "reports.audit", "it.assets", "intel.fraud", "intel.room",
      "intel.decisions",
      // The pay run's Finance check (totals only), the ledger, supplier
      // payables and Other payments (LEDGER 24bf).
      "pay.check", "pay.runcorr", "otherpay.list", "hirepol.check",
      "leaveadv.list",
      // Group view (24cx): rates, entity ledgers and recharges; never a
      // person's payslip, so not entities.pay.
      "entities.rates", "entities.ledger", "entities.recharges",
      "loanask.list",
      "ledger.journals", "ledger.chart", "ledger.trial", "ledger.matrix",
      "ledger.periods", "ledger.export", "accountant.workspace",
      "books.statements", "books.close", "books.recurring", "books.import",
      "books.payables", "books.integrity",
      "payables.suppliers", "payables.bills", "payables.payments",
      "payables.statement",
      "stock.items", "stock.movements", "stock.low", "stock.valuation",
      "stock.locations", "stock.transfers", "stock.reservations",
      "stock.counts", "stock.receipts", "stock.byplace", "stock.variances",
      "assets.register", "assets.categories", "assets.run",
      "assets.report",
      "budgets.plan", "budgets.actual", "budgets.approval",
      "sales.customers", "sales.quotes", "sales.invoices", "sales.receipts",
      "sales.aging",
      // The tax returns: prepares or reviews (finance-b tax).
      "taxreturns.vat", "taxreturns.ct",
      // CRM and sales, read only (24dk).
      "crm.overview", "crm.leads", "crm.contacts", "crm.pipeline",
      "crm.activities", "crm.quotes", "crm.renewals", "crm.nudges",
      "crm.reports",
      "exppolicy.breaches", "exppolicy.reports"],
    data: ["expense claims", "bank statement and its matches",
      "ledger journal and export", "cost against budget and forecast",
      "loans, fines and charges owed by staff", "provision totals",
      "audit trail"],
    pay: "totals", assignedBy: ["gm", "hr"], hrNeedsGmSignOff: true,
    excludes: ["auditor_readonly"], readOnly: false, status: "demo",
    baseRole: "employee" },
  { id: "accountant", label: label("Accountant", "محاسب"),
    job: "Prepares claims, reconciliation and loan lines for the finance " +
      "officer to check.",
    areas: ["pay.expenses", "pay.recon", "reports.recon", "pay.fines",
      "pay.loans", "reports.loans", "reports.journal", "ledger.journals",
      "ledger.chart", "ledger.trial", "ledger.matrix", "ledger.periods",
      "books.statements", "books.close", "books.recurring", "books.import",
      "books.payables", "books.integrity",
      "payables.suppliers", "payables.bills", "payables.payments",
      "payables.statement",
      "stock.items", "stock.movements", "stock.low", "stock.valuation",
      "stock.locations", "stock.transfers", "stock.reservations",
      "stock.counts", "stock.receipts", "stock.byplace", "stock.variances",
      "assets.register", "assets.categories", "assets.run",
      "assets.report",
      "sales.customers", "sales.quotes", "sales.invoices", "sales.receipts",
      "sales.aging",
      "entities.rates", "entities.ledger", "entities.recharges",
      // CRM and sales, read only (24dk).
      "crm.overview", "crm.leads", "crm.contacts", "crm.pipeline",
      "crm.activities", "crm.quotes", "crm.renewals", "crm.nudges",
      "crm.reports"],
    data: ["expense claims", "bank statement and its matches",
      "loans, fines and charges owed by staff", "ledger journal"],
    pay: "totals", assignedBy: ["gm", "hr"], hrNeedsGmSignOff: true,
    excludes: ["auditor_readonly"], readOnly: false, status: "demo",
    baseRole: "employee" },
  { id: "pro_coordinator", label: label("PRO coordinator", "منسق العلاقات"),
    job: "Runs visas, cards and government papers: expiries, PRO cases, " +
      "letters from authorities.",
    areas: ["people.expiring", "people.doc-expiry", "people.pro-cases",
      "people.gov-letters", "people.visas", "people.documents",
      "people.doc-intake", "people.calendar", "people.insurance",
      "people.letter-codes"],
    data: ["visa, card and passport dates", "PRO cases and their fees",
      "government letters", "document register"],
    pay: "none", assignedBy: ["gm", "hr"], hrNeedsGmSignOff: true,
    excludes: ["auditor_readonly"], readOnly: false, status: "demo",
    baseRole: "employee" },
  { id: "office_admin", label: label("Office administrator",
    "مسؤول المكتب"),
    job: "Keeps the document register, company papers, assets and the " +
      "papers of arriving staff.",
    areas: ["people.expiring", "people.doc-expiry", "people.gov-letters",
      "people.visas", "people.documents", "people.doc-intake",
      "people.calendar", "people.insurance", "people.pro-cases",
      "people.letter-codes", "it.assets"],
    data: ["document register", "expiry dates", "government letters",
      "office assets"],
    pay: "none", assignedBy: ["gm", "hr"], hrNeedsGmSignOff: true,
    excludes: ["auditor_readonly"], readOnly: false, status: "demo",
    baseRole: "employee" },
  { id: "compliance_officer", label: label("Compliance officer",
    "مسؤول الالتزام"),
    job: "Watches expiries, the regulated-role register, policy " +
      "acknowledgement and the audit trail.",
    areas: ["people.expiring", "people.doc-expiry", "people.compliance",
      "people.calendar", "people.emiratisation", "people.policies",
      "people.training", "people.incidents",
      "reports.audit", "reports.inspection", "reports.safety-incidents",
      "reports.headcount", "reports.nationality", "reports.documents",
      "intel.exit", "intel.concerns"],
    data: ["expiry feed", "regulated-role register (stub)",
      "policy acknowledgement", "incidents", "audit trail",
      "inspection pack", "headcount by nationality"],
    pay: "totals", assignedBy: ["gm"], hrNeedsGmSignOff: true,
    excludes: [], readOnly: false, status: "demo", baseRole: "employee" },
  { id: "fleet_manager", label: label("Fleet manager", "مدير الأسطول"),
    job: "Keeps company cars, their fines and charges, and the asset list.",
    areas: ["pay.fines", "it.assets"],
    data: ["fines and charges", "assets"],
    pay: "totals", assignedBy: ["gm", "hr"], hrNeedsGmSignOff: true,
    excludes: ["auditor_readonly"], readOnly: false, status: "demo",
    baseRole: "employee" },
  { id: "recruiter", label: label("Recruiter", "مسؤول التوظيف"),
    job: "Works vacancies, candidates and referrals; no offer pay.",
    areas: ["people.board", "people.vacancies", "people.referrals",
      "intel.alumni"],
    data: ["vacancies", "candidates and interview scores", "referrals"],
    pay: "none", assignedBy: ["gm", "hr"], hrNeedsGmSignOff: true,
    excludes: [], readOnly: false, status: "demo", baseRole: "employee" },
  { id: "branch_manager", label: label("Branch manager", "مدير الفرع"),
    job: "Runs a branch: coverage, rosters, attendance corrections and " +
      "the people's goals.",
    areas: ["time.corrections", "people.board", "people.goals"],
    data: ["the branch team, their attendance and rosters",
      "candidate scores", "goals"],
    pay: "none", assignedBy: ["gm"], hrNeedsGmSignOff: true,
    excludes: ["auditor_readonly"], readOnly: false, status: "demo",
    baseRole: "manager" },
  { id: "auditor_readonly", label: label("Auditor", "المدقق"),
    job: "Reads the audit trail and the inspection pack; changes nothing.",
    areas: ["reports.audit", "reports.inspection", "intel.concerns"],
    data: ["audit trail", "inspection pack (payroll totals)"],
    pay: "totals", assignedBy: ["gm"], hrNeedsGmSignOff: true,
    excludes: ["finance_officer", "accountant", "pro_coordinator",
      "office_admin", "fleet_manager", "branch_manager", "sales_manager",
      "sales_rep", "service_manager", "service_agent"],
    readOnly: true, status: "demo", baseRole: "employee" },
  { id: "chairman_readonly", label: label("Chairman", "رئيس مجلس الإدارة"),
    job: "Reads the company status area by area; decides nothing here.",
    areas: ["reports.owner-brief", "reports.board-pack",
      "reports.dashboard-exec", "reports.audit", "intel.org-merge-shared",
      "intel.latency", "intel.bus-factor"],
    data: ["company status by area", "owner brief", "board pack",
      "payroll totals", "bus-factor list (roles, not people's pay)"],
    pay: "totals", assignedBy: ["gm"], hrNeedsGmSignOff: false,
    excludes: [], readOnly: true, status: "demo", baseRole: "gm" },
  { id: "sales_manager", label: label("Sales manager", "مدير المبيعات"),
    job: "Runs the sales pipeline: leads, quotations, sign-off of quotes " +
      "by amount, renewals and the CRM templates.",
    areas: ["crm.overview", "crm.leads", "crm.contacts", "crm.pipeline",
      "crm.activities", "crm.quotes", "crm.renewals", "crm.nudges",
      "crm.reports", "setup.crm-templates"],
    data: ["leads, contacts and companies", "opportunities and forecast",
      "quotations and their sign-off", "renewals and follow-ups"],
    pay: "none", assignedBy: ["gm", "hr"], hrNeedsGmSignOff: true,
    excludes: ["auditor_readonly"], readOnly: false, status: "demo",
    baseRole: "employee" },
  { id: "sales_rep", label: label("Sales representative",
    "مندوب مبيعات"),
    job: "Works leads and opportunities, writes quotations and sends " +
      "them for sign-off; does not sign off.",
    areas: ["crm.overview", "crm.leads", "crm.contacts", "crm.pipeline",
      "crm.activities", "crm.quotes", "crm.renewals", "crm.nudges",
      "crm.reports"],
    data: ["leads, contacts and companies", "opportunities",
      "quotations (own, for sign-off)", "renewals and follow-ups"],
    pay: "none", assignedBy: ["gm", "hr"], hrNeedsGmSignOff: true,
    excludes: ["auditor_readonly"], readOnly: false, status: "demo",
    baseRole: "employee" },
  { id: "service_manager", label: label("Service desk manager",
    "مدير مكتب الخدمة"),
    job: "Runs the service desk: queues, service limits, help articles, " +
      "escalations and the service reports.",
    areas: ["helpdesk.overview", "helpdesk.tickets", "helpdesk.intake",
      "helpdesk.articles", "helpdesk.visits", "helpdesk.reports",
      "helpdesk.my"],
    data: ["customer tickets and staff requests", "queues and service " +
      "limits", "help articles and canned replies", "satisfaction answers"],
    pay: "none", assignedBy: ["gm", "hr"], hrNeedsGmSignOff: true,
    excludes: ["auditor_readonly"], readOnly: false, status: "demo",
    baseRole: "employee" },
  { id: "service_agent", label: label("Service desk agent",
    "موظف مكتب الخدمة"),
    job: "Answers tickets in the queues they work: replies, notes, " +
      "hand-offs and site visits; does not change queues or limits.",
    areas: ["helpdesk.overview", "helpdesk.tickets", "helpdesk.intake",
      "helpdesk.articles", "helpdesk.visits", "helpdesk.reports",
      "helpdesk.my"],
    data: ["customer tickets and staff requests", "help articles"],
    pay: "none", assignedBy: ["gm", "hr"], hrNeedsGmSignOff: true,
    excludes: ["auditor_readonly"], readOnly: false, status: "demo",
    baseRole: "employee" },
  { id: "agency_admin", label: label("Agency administrator",
    "مسؤول الوكالات"),
    job: "Insurer only: agents, licences and commission statements.",
    areas: [], data: ["agent register (not built)"],
    pay: "none", assignedBy: ["gm"], hrNeedsGmSignOff: true,
    excludes: [], readOnly: false, status: "data-only",
    baseRole: "employee" },
  { id: "claims_underwriting_staff", label: label(
    "Claims and underwriting staff", "موظفو المطالبات والاكتتاب"),
    job: "Insurer only: licence and training register of regulated roles.",
    areas: [], data: ["licence register (not built)"],
    pay: "none", assignedBy: ["gm"], hrNeedsGmSignOff: true,
    excludes: [], readOnly: false, status: "data-only",
    baseRole: "employee" },
];

export const GRANT_IDS: readonly GrantId[] = GRANTS.map((g) => g.id);

export const grantOf = (id: GrantId): Grant =>
  GRANTS.find((g) => g.id === id)!;

/**
 * Areas that show ONE person's salary, payslip or pay lines. No grant
 * may list one (a test enforces it), and only HR and the General
 * manager reach them, plus each person's own payslip pages.
 */
export const PERSON_PAY: readonly string[] = [
  "pay.run", "pay.approve", "pay.file", "pay.runs", "pay.offcycle",
  "pay.corrections", "pay.revisions", "pay.deductions", "pay.settlements",
  "pay.gate", "pay.what-if", "pay.advice", "pay.hold", "pay.bonus",
  "pay.commission", "pay.prior", "pay.exit", "pay.sandbox", "pay.myslip",
  "me.payslips", "people.comp-plan", "people.workforce-plan",
  "people.offers", "people.requisitions", "people.hiring-requests",
  "people.transfers", "people.joiners", "people.leavers", "people.end",
  "people.exit", "people.new-employee", "people.letters",
  "reports.summary", "reports.departments", "reports.files",
  "reports.elements", "reports.trend", "reports.variance",
  "reports.overtime", "reports.analysis", "reports.employer-cost",
  "reports.dashboard-hr", "reports.ask", "reports.templates",
  "reports.anomalies", "reports.error-remedies", "reports.all",
  "time.encash", "time.liability", "setup.parallel", "setup.cover",
  "intel.whatif", "intel.org-merge", "intel.pay-equity",
];

/** The seat someone signs in with: base role, grants, read-only flag. */
export interface Seat {
  role: Role;
  grants: readonly GrantId[];
  /** The chairman's board: only the areas a grant lists, no actions. */
  readOnly?: boolean;
  /** Area ids the company's module switches hide (intel/ops/module). */
  hidden?: readonly string[];
  /** A support seat (security review, B1): judged by its route map only. */
  support?: SupportViewer;
}

/** A role word (a bare base role) or a full seat. */
export type Viewer = Role | Seat;

export const asSeat = (v: Viewer): Seat =>
  typeof v === "string" ? { role: v, grants: [] } : v;

/** The seat of the signed-in state. */
export function seatOf(s: { role: Role; seatGrants: readonly GrantId[];
  readOnly: boolean; ops?: OpsSlice["ops"];
  entities?: { groupView: boolean };
  rbuilder?: BuilderSlice["rbuilder"] } & SupportState): Seat {
  const hidden = [
    ...(s.ops === undefined ? [] : hiddenAreaIds(s.ops.settings)),
    ...builderHiddenIds(s),
    // The group's areas exist only while Group view is on.
    ...(s.entities?.groupView === true ? [] : GROUP_AREA_IDS)];
  const support = supportViewerOf(s);
  return { role: s.role, grants: s.seatGrants,
    ...(s.readOnly ? { readOnly: true } : {}),
    ...(hidden.length > 0 ? { hidden } : {}),
    ...(support === undefined ? {} : { support }) };
}

/** True when one of the grants lists the area. */
export const grantsOpen = (grants: readonly GrantId[], areaId: string)
  : boolean => grants.some((g) => grantOf(g).areas.includes(areaId));

/** The grants that list the area (for the reason a seat gives). */
export const grantsFor = (grants: readonly GrantId[], areaId: string)
  : GrantId[] => grants.filter((g) => grantOf(g).areas.includes(areaId));

/** Seat words for a person, e.g. "Finance officer, Accountant". */
export const seatWords = (grants: readonly GrantId[],
  lang: "en" | "ar" = "en"): string =>
  grants.map((g) => grantOf(g).label[lang]).join(", ");

/** True when no two of the grants exclude each other. */
export function grantsCompatible(grants: readonly GrantId[]): boolean {
  return grants.every((g) => grantOf(g).excludes
    .every((x) => !grants.includes(x)));
}

/** May the viewer see everyone's expiries and papers (not only their
 * own)? HR and the General manager; and these seats. */
export const SEES_ALL_PAPERS: readonly GrantId[] = ["pro_coordinator",
  "office_admin", "compliance_officer"];

/** Seats that WORK the papers lists (start a renewal, share with the
 * PRO, answer an authority); the rest of SEES_ALL_PAPERS only read. */
export const WORKS_PAPERS: readonly GrantId[] = ["pro_coordinator",
  "office_admin"];

/** Seats that prepare the bank reconciliation (the General manager
 * signs it off; preparer and signer are never the same person). */
export const WORKS_RECON: readonly GrantId[] = ["finance_officer",
  "accountant"];

export const worksRecon = (grants: readonly GrantId[]): boolean =>
  grants.some((g) => WORKS_RECON.includes(g));

export const worksPapers =(grants: readonly GrantId[]): boolean =>
  grants.some((g) => WORKS_PAPERS.includes(g));

export const seesAllPapers = (grants: readonly GrantId[]): boolean =>
  grants.some((g) => SEES_ALL_PAPERS.includes(g));
