import { describe, expect, it } from "vitest";
import * as demoData from "@payroll/demo-data";
import { canonical, sha256 } from "@payroll/tenant";
import { defineModule, slice } from "../../src/kernel/define";
import { buildRegistry, registry } from "../../src/kernel/registry";
import * as legacy from "../../src/kernel/legacy-order";
import { buildUi, ui } from "../../src/kernel/ui";
import { INITIAL } from "../../src/demo/state";
import { SECTIONS } from "../../src/demo/route";
import { PURCHASE_TYPES } from "../../src/purchase/state";
import { ITEM_TYPES } from "../../src/item/href";
import { ALL_AREAS } from "../../src/nav/areas";
import { VIEWS } from "../../src/views";
import { filesUnder, readWeb } from "../helpers/files";

/**
 * The module registry replaced six shared lists. The fixture holds what
 * those lists said before (taken from the untouched code), so this
 * proves the registered set equals today's set, in today's order.
 */
interface Today {
  areas: [string, string, string][];
  sections: string[];
  views: string[];
  itemTypes: string[];
  fixKinds: string[];
  reducers: Record<string, string>;
  initialKeys: string[];
  /** Per state key: the first 40 hex digits of the sha256 of its start
   * value (a long text would not fit a line). */
  initial: Record<string, string>;
  auditCases: string[];
  demoDataExports: string[];
}
const today: Today = JSON.parse(readWeb(
  "tests/unit/fixtures/today-set.json"));

/** The labour module (site crews, papers, trades). */
const LABOUR_AREAS = ["labour.crews", "labour.papers", "labour.trades",
  "labour.report"];

/** The finance ledger (24aw): its five pages, in Reports. */
const LEDGER_AREAS = ["ledger.journals", "ledger.chart", "ledger.trial",
  "ledger.matrix", "ledger.periods", "ledger.expense-map"];
/** Supplier payables (suppliers, bills, payment batches, statement check). */
const PAYABLES_AREAS = ["payables.suppliers", "payables.bills",
  "payables.payments", "payables.statement"];

/** Stock: items, movements, low stock, valuation (Reports, Finance). */
const STOCK_AREAS = ["stock.items", "stock.movements", "stock.low",
  "stock.valuation", "stock.locations", "stock.transfers",
  "stock.reservations", "stock.counts", "stock.receipts", "stock.byplace",
  "stock.variances"];

/** Budgets: plan, against actual, sign-off (Reports, Finance). */
const BUDGETS_AREAS = ["budgets.plan", "budgets.actual",
  "budgets.approval"];

/** Fixed assets: register, categories, run, report (Reports, Finance). */
const ASSETS_AREAS = ["assets.register", "assets.categories",
  "assets.run", "assets.report"];

/** Sales invoicing: customers, quotes, invoices, receipts, aging. */
const SALES_AREAS = ["sales.customers", "sales.quotes", "sales.invoices",
  "sales.receipts", "sales.aging"];

/** The bank feed status page (24dj), in Reports under Finance links. */
const FEED_AREAS = ["ledger.feed"];

/** E-invoicing readiness: checks, dates, report, structured export. */
const EINV_AREAS = ["einvoice.readiness", "einvoice.checks",
  "einvoice.export"];

/** Multi-entity and multi-currency (24cx): shown only in Group view. */
const ENTITY_AREAS = ["entities.overview", "entities.profile",
  "entities.rates", "entities.pay", "entities.ledger", "entities.moves",
  "entities.recharges", "setup.group-view"];

/** The books of a small company (24dm). */
const BOOKS_AREAS = ["books.statements", "books.close", "books.recurring",
  "books.import", "books.payables", "books.integrity"];

/** Purchase (task 17, LEDGER 24dl): off for the sample company. */
const PURCHASE_AREAS = ["purchase.requisitions", "purchase.rfq",
  "purchase.orders", "purchase.receipts", "purchase.bills",
  "purchase.commitments", "purchase.performance", "purchase.settings"];

/** The pay run's Finance check and Other payments (24bf). */
const FLOW_AREAS = ["pay.check", "otherpay.list", "pay.runcorr"];

/** Website and social media insights (24dc). */
const INSIGHTS_AREAS = ["insights.website", "insights.social",
  "insights.import",
  // The deeper phases (24dp): analysis, saved views, schedules, alerts,
  // seat permissions and the privacy page.
  "insights.acquisition", "insights.campaigns", "insights.funnel",
  "insights.content", "insights.compare", "insights.saved",
  "insights.schedules", "insights.alerts", "insights.access",
  "insights.privacy"];

/** The journal export page (24bx). */
const GEX_AREAS = ["ledger.export"];

/** The named connectors page (24cv). */
const CONN_AREAS = ["setup.connectors"];
/** The messaging channel's pages (24cw): setup, delivery log, mine. */
/** Error monitoring (24al, 24cy): errors, uptime, alert rules. */
const MON_AREAS = ["monitor.errors", "monitor.uptime",
  "setup.monitor-rules"];
const MSG_AREAS = ["setup.messaging", "setup.messaging-log",
  "me.messaging"];

/** The hiring requisition's settings and Finance check, and leave
 * salary in advance (24cf). */
const REQ_AREAS = ["setup.hire-rules", "hirepol.check",
  "me.leave-advance", "leaveadv.list"];

/** The daily-work desk's second batch (append-only, own lines). */
const DESK_BATCH_2 = [
  "desk.paste",
  "desk.concierge",
  "desk.table",
  "desk.safety",
  "desk.my-safety",
  "desk.my-week",
  "desk.access",
  "desk.vendors",
  "desk.fuel",
  "desk.equity",
  "desk.bonus",
];

/** The intelligence ideas (task 35, 30 Nov): append-only. */
const DESK_BATCH_3 = [
  "desk.midday", "desk.residence", "desk.my-residence",
  "desk.cashflow", "desk.remit", "desk.focus", "desk.space",
  "desk.quota", "desk.hiroi", "desk.dup-work", "desk.building",
  "desk.ct-flags", "desk.policy-gap", "desk.ip-leak",
];

/**
 * What modules added after the registry landed (the insurer's two).
 * Append-only: the checks below strip exactly these and compare what is
 * left with today's lists. Position is checked by "new entries come
 * last" below: frozen legacy order first, everything else after it by id.
 */
const ADDED = {
  areas: ["pay.gm", "setup.wps-route", "people.labour-hire",
    "people.labour-exit",
    "people.labour-notice", "reports.labour-reference",
    "people.part-time", "people.probation-check",
    "people.hire-cost", "people.hire-emirati",
    "reports.hire-cost", "setup.candidate-retention",
    "time.absences", "time.leave-balances", "me.absence",
    "setup.pay-policy", "reports.pension-contributions",
    "reports.dews-statement",
    "commissions.statements", "commissions.clawbacks",
    "commissions.report", "regroles.register", "regroles.report",
    "commissions.settings", "regroles.list", ...DESK_BATCH_2, ...DESK_BATCH_3,
    ...LABOUR_AREAS, ...LEDGER_AREAS, ...PAYABLES_AREAS, ...STOCK_AREAS,
    ...BUDGETS_AREAS, ...ASSETS_AREAS, ...SALES_AREAS, ...EINV_AREAS,
    ...FEED_AREAS,
    "me.resign",
    ...PURCHASE_AREAS,
    ...FLOW_AREAS, ...GEX_AREAS, ...BOOKS_AREAS, ...CONN_AREAS,
    ...INSIGHTS_AREAS,
    ...REQ_AREAS, ...MSG_AREAS, ...MON_AREAS, "time.warnings",
    "me.warnings",
    // The leaver's own settlement page (24cl).
    "me.settlement-doc", ...ENTITY_AREAS,
    // Security and platform (task 24).
    "setup.second-step", "setup.photo-privacy", "setup.residency",
    "setup.config-versions", "setup.chat-cards", "setup.notify-email",
    "me.notify-email", "me.demo-mailbox", "setup.security-review",
    // CRM and sales (24dk).
    "crm.overview", "crm.leads", "crm.contacts", "crm.pipeline",
    "crm.activities", "crm.quotes", "crm.renewals", "crm.nudges",
    "crm.reports", "setup.crm-templates",
    // Recurring and unit pay, contributions by days worked (24da).
    "payelements.list", "payelements.contributions",
    // Gratuity liability and its accrual posting (24da rows 24, 25).
    "gratacc.report",
    // Loans asked for from the portal (24da row 30).
    "me.loan-ask", "loanask.list",
    // Bulk settlements, resettlement, salary history, SWIFT (24da).
    "pay.bulk-settle", "pay.resettle", "pay.salary-history",
    "pay.bank-records",
    // Attendance in pay and back from long leave (payroll depth D).
    "setup.attendance-pay", "time.duty-resumption",
    // Comp-off ledger and the Bradford score (time extras, slice a).
    "time.bradford", "time.comp-off-ledger", "me.comp-off",
    // The work-from-home desktop agent (slice c, 30 Nov).
    "me.wfh-agent", "time.wfh-agent",
    // Attendance devices (IT's panel only).
    "time.devices", "time.device-punches",
    // Project billing (build-time-extras, slice e).
    "time.billing", "time.billing-drafts", "me.project-hours",
    "ops.meetings",
    // The bank channel page and the tax returns (finance-b).
    "bankchan.page", "taxreturns.vat", "taxreturns.ct",
    // Pay benchmarks, postings, workflow, accountant, mail merge (hiring).
    "benchmarks.bands", "people.rec-postings", "people.rec-pool-match",
    "setup.workflows", "accountant.workspace", "people.letter-library",
    "people.letter-batches",
    // Learning (courses, paths, certificates).
    "learning.home", "learning.catalogue", "learning.paths",
    "learning.expiring", "me.learning", "reports.learning",
    // Engagement: surveys and the recognition wall.
    "engage.surveys", "engage.builder", "engage.wall",
    "me.engage-surveys", "me.engage-give",
    // Scheduled reports.
    "schedule.list", "schedule.log",
    // The Assistant, its rules and the receipt scanner.
    "assist.me", "assist.reports", "assist.rules-me", "assist.rules",
    "assist.scan", "assist.scan-requests",
    // 360 feedback and the nine-box.
    "people.review360", "people.ninebox", "me.feedback-requests",
    "me.360-result",
    // The report builder, BI feed and statutory layouts (REP-018/20/21).
    "reports.builder", "reports.feed", "reports.statutory",
    // Payroll depth 2 (task 25).
    "setup.mid-month-change", "setup.deduction-basis", "pay.start-run",
    "pay.selective-payments",
    "airticket.mine", "airticket.register", "airticket.claims",
    "airticket.setup", "setup.calsync", "me.calsync", "setup.day-rules",
    "time.days-from-hours", "exppolicy.setup", "exppolicy.breaches",
    "exppolicy.reports", "exppolicy.mine", "time.partleave",
    "time.partleave-signoff", "time.partleave-book", "setup.partleave",
    "time.staffing", "setup.staffing",
    // People core (24dl task 19).
    "people.suspension", "setup.suspension", "me.suspension",
    "me.net-news", "me.net-pages", "me.net-directory",
    "people.net-manage", "people.docgaps", "me.docgaps",
    "people.terms", "setup.pterms", "setup.pterms-categories",
    "reports.pterms-category", "me.pterms", "setup.data-import",
    "time.tempstaff",
    // The talent extras (24dm).
    "talentsw.setup", "assess.interviews", "assess.sets", "assess.results",
    "payprop.proposals", "payprop.table", "payprop.report",
    "succession.map", "succession.pools", "succession.report",
    "verify.cases", "verify.settings",
    // People care (empathetic mode, delegation board).
    "uxpeople.care"],
  sections: [
    "labourrules", "parttime", "hirecost", "commissions",
    "regulated-roles", "labour", "ledger", "resign",
    "absence", "payables", "otherpay", "paypolicy", "hirepol", "leaveadv",
    "warnings", "exitdoc", "payelements", "gratacc", "loanask", "bulkexit",
    "payhist", "attpay", "resume", "compoff", "wfh-agent", "devices",
    "billing", "meetings", "assets", "stock", "budgets", "sales",
    "bankchan", "taxreturns", "einvoice",
    "insights", "messaging", "monitor", "entities", "benchmarks", "careers",
    "workflow", "accountant", "mailmerge", "learning", "engage", "schedule",
    "assist", "review360", "midmonth", "dedbasis", "runkey", "selpay",
    "second-step", "photo-privacy", "residency", "config-versions",
    "notify-cards", "notify-email", "security-review", "crm", "books",
    "airticket", "calsync", "dayrules", "exppolicy", "partleave", "staffing",
    "purchase", "suspension", "intranet", "docgaps", "pterms", "dimport",
    "tempstaff", "talent-extras", "talent-assess", "talent-payprop",
    "talent-succession", "talent-verify",
    "uxpeople"],
  itemKinds: ["agent-statement", "regulated-role", "labour", "resign",
    "absence", "shortfall", "warning", "learning", "suspension",
    "tempsheet", "run-step", "other-payment"],
  fixKinds: ["commissions", "regrole", "resign", "absence", "shortfall",
    "warning", "learning", "suspension",
    "tempsheet"],
  reducers: ["lr", "pt", "hc",
    "agentcom-prepare", "agentcom-unprepare", "agentcom-decide",
    "agentcom-undecide", "agentcom-book", "agentcom-unbook",
    "regrole-signoff", "regrole-unsign", "agentcom-setting",
    "agentcom-setting-undo", "regrole-list", "regrole-list-undo",
    "labour-log", "labour-unlog", "ledger-log", "books-log", "resign-new",
    "resign-mark",
    "resign-unmark",
    // The absence module (24bb).
    "absence-record", "absence-void", "absence-proof", "absence-keep-open",
    "absence-policy", "absence-settings", "absence-call",
    // The e-invoicing readiness module (finance B).
    "einv-log",
    // The payables module (24ax).
    "pay-supplier-add", "pay-supplier-edit", "pay-acct-request",
    "pay-acct-decide", "pay-acct-undo", "pay-bill-save",
    "pay-bill-submit", "pay-bill-takeback", "pay-bill-decide",
    "pay-bill-undo", "pay-batch-create", "pay-batch-decide",
    "pay-batch-undo", "pay-batch-paid", "pay-stmt-add",
    // The budgets module.
    "bud-new", "bud-cc-save", "bud-submit", "bud-takeback", "bud-decide",
    "bud-discard", "bud-reason", "bud-reason-decide", "bud-settings",
    // The stock module: items and movements.
    "stk-item-add", "stk-item-edit", "stk-in", "stk-out", "stk-adjust",
    "stk-void",
    // Stock depth: places, transfers, holds, counts and reorder requests.
    "stk-place-add", "stk-place-edit", "stk-xfer-send", "stk-xfer-receive",
    "stk-xfer-cancel", "stk-res-add", "stk-res-release",
    "stk-count-start", "stk-count-line", "stk-count-close",
    "stk-count-cancel", "stk-req-raise", "stk-req-close",
    // The fixed assets module.
    "fa-asset-add", "fa-asset-edit", "fa-run-prepare", "fa-run-withdraw",
    "fa-run-decide", "fa-dispose", "fa-cat-ask", "fa-cat-decide",
    "fa-cat-withdraw",
    // The sales invoicing module.
    "sal-customer-add", "sal-customer-edit", "sal-quote-save",
    "sal-quote-send", "sal-quote-decide", "sal-quote-convert",
    "sal-inv-save", "sal-inv-submit", "sal-inv-takeback", "sal-inv-decide",
    "sal-inv-undo", "sal-inv-void", "sal-void-undo", "sal-rcpt-add",
    "sal-rcpt-undo", "sal-stmt-add",
    // The pay run's chain and the file's life, and Other payments (24bf).
    "rf-chain", "rf-check", "rf-check-undo", "rf-resubmit", "rf-issue",
    "rf-submit", "rf-result", "rf-close", "op-save", "op-send", "op-sign",
    "op-decline", "op-undo", "op-paid",
    // The red flags module and the justification action (24bk).
    "hrf-paypolicy", "hrf-short-reason", "hrf-short-decide",
    "absence-justify",
    // The Emirati records module (24bt): one reducer type, one slice.
    "emirati",
    // The journal export log (24bx).
    "gex-log",
    // The named connectors' log (24cv).
    "conn-log",
    // The insights log (24dc).
    "insights-log", "insights-sched", "insights-views", "insights-rules",
    "insights-seats",
    // The settlement document of the exit flow (24cd).
    "settle-doc-issue", "settle-doc-sign", "settle-doc-refuse",
    "settle-doc-withdraw", "settle-doc-undo",
    // The hiring requisition's settings and check, and leave salary in
    // advance (24cf).
    "hp-chain", "hp-nationality", "hp-tpl-save", "hp-tpl-reset",
    "hp-tpl-add", "hp-tpl-remove", "hp-check", "hp-check-undo",
    "la-send", "la-sign", "la-decline", "la-undo", "la-withdraw",
    "la-paid", "la-policy",
    // Warnings from attendance (24ce).
    "warn-book", "warn-decline", "warn-statement", "warn-letter",
    "warn-issue", "warn-grieve", "warn-answer", "warn-revoke",
    "warn-settings", "warn-sick-open", "warn-sick-evidence",
    "warn-sick-decide",
    // The settlement settings and a person's contract notice (24cl).
    "exit-policy-set", "exit-notice-set",
    // Security and platform (task 24).
    "second-step-config", "second-step-record", "second-step-tick",
    "photo-stripped", "res-set", "res-propose", "res-book", "res-decline",
    "res-withdraw", "notify-email-setting", "notify-email-pref",
    "notify-email-test", "notify-email-batch", "notify-email-settle",
    "ncards-setting", "ncards-test", "ncards-decision", "ncards-settle",
    // Recurring and unit pay elements and their switches (24da).
    "pel-create", "pel-change", "pel-end", "pel-setting",
    // Gratuity accrual posting setting (24da row 24).
    "ga-setting",
    // Loans asked for from the portal (24da row 30).
    "lr-send", "lr-sign", "lr-decline", "lr-undo", "lr-withdraw",
    "lr-paid", "lr-policy",
    // Bulk settlements and resettlement runs, salary history and SWIFT
    // codes (24da rows 26, 27 and 37).
    "bx-book", "bx-unbook", "bx-pay", "bx-pay-undo", "bx-run",
    "bx-run-sign", "bx-run-decline", "bx-run-paid", "bx-run-undo",
    "ph-store", "ph-unstore", "ph-swift",
    // Attendance in pay and back from long leave (payroll depth D).
    "attpay-policy", "resume-confirm", "resume-undo", "resume-policy",
    // Comp-off (time extras, slice a).
    "co-work", "co-ask", "co-sign", "co-decline", "co-undo", "co-withdraw",
    "co-rule",
    "wfha-consent", "wfha-withdraw", "wfha-start", "wfha-send",
    "wfha-pause", "wfha-resume", "wfha-stop", "wfha-history",
    "wfha-retention",
    // Attendance devices: registry, import, match.
    "dev-add", "dev-edit", "dev-status", "dev-import", "dev-match",
    "dev-decline", "dev-reopen",
    // Project billing (slice e).
    "bill-log", "bill-unlog", "bill-sign", "bill-unsign", "bill-draft",
    "bill-hand", "bill-withdraw",
    "pro-fin-decide",
    "pro-fin-undecide", "pro-handoff", "pro-pay", "pro-unpay",
    "pro-unhandoff",
    "meeting-create", "meeting-reply", "meeting-reply-undo",
    "meeting-take-time", "meeting-cancel", "meeting-minutes",
    "meeting-task-edit", "meeting-task-accept", "meeting-task-skip",
    "meeting-task-undo",
    // Bank feed, bank channel and tax returns (finance-b).
    "feed-pull", "bc-send", "bc-read",
    "tax-claim", "tax-portal", "tax-adj-add", "tax-adj-remove", "tax-sbr",
    "tax-step", "tax-undo", "tax-decline", "tax-pdf",
    // Messaging, monitoring and removal on request (platform).
    "msg-log", "mon-log", "removal",
    // Pension and DEWS settings and the cohort record (24cx).
    "pension",
    // Multi-entity and multi-currency (24cx).
    "ent-view", "ent-active", "ent-rate-add", "ent-rate-void",
    "ent-profile-save", "ent-move", "ent-pay-set", "ent-pay-post",
    "ent-recharge",
    // Pay benchmarks, postings, workflow, accountant, mail merge (hiring).
    "bm-import", "bm-clear", "postings", "wf-save", "wf-switch",
    "acct-grant", "acct-ungrant", "acct-extend", "acct-extend-undo",
    "acct-revoke", "acct-reinstate", "acct-share", "acct-unshare",
    "acct-withdraw", "acct-rewind", "acct-comment", "acct-uncomment",
    "acct-resolve", "acct-reopen", "acct-view", "mm-template-save",
    "mm-batch",
    // Learning, engagement, scheduled reports, assistant, 360 (people-extras).
    "learn-log", "learn-unlog", "engage-survey", "engage-answer",
    "engage-kudo", "engage-hide", "engage-unhide", "sched-add",
    "sched-pause", "sched-resume", "sched-delete", "sched-run",
    "assist-log", "assist-ai-settings", "r360-log", "r360-unlog",
    // The report builder (REP-018).
    "rb-set", "rb-view-save", "rb-view-remove", "rb-view-share",
    "rb-token-add", "rb-token-revoke", "rb-export",
    "wps-route-set", "pay-notice-send", "pay-notice-undo",
    "pay-notice-read", "pc-create", "pc-sign", "pc-decline", "pc-void",
    // Payroll depth 2 (task 25).
    "midmonth-policy", "midmonth-add", "midmonth-signoff",
    "dedbasis-policy", "runkey-create", "runkey-void",
    "runkey-sign-off", "selpay-split", "selpay-signoff",
    "selpay-release", "selpay-undo", "selpay-policy",
    // The CRM module (24dk).
    "crm-template-set", "crm-template-edit", "crm-template-add",
    "crm-company-save", "crm-contact-save", "crm-lead-save",
    "crm-lead-state", "crm-lead-convert", "crm-opp-save", "crm-opp-move",
    "crm-activity-add", "crm-activity-done", "crm-activity-reopen",
    "crm-attach", "crm-detach", "crm-note", "crm-quote-save",
    "crm-quote-submit", "crm-quote-decide", "crm-quote-takeback",
    "crm-quote-send", "crm-quote-answer", "crm-quote-revise",
    "crm-quote-convert", "crm-nudge-send", "crm-renewal-start",
    "crm-renewal-close",
    "at-settings", "at-entitle", "at-claim", "at-claim-sign",
    "at-claim-decline", "at-claim-book", "at-link", "cal-settings",
    "cal-connect", "cal-disconnect", "cal-sync", "cal-demo-change",
    "dyr-policy", "exp-policy-save", "exp-policy-exception", "pl-settings",
    "pl-raise", "pl-signoff", "pl-book", "pl-decline", "pl-withdraw",
    "stf-save",
    // The purchase module (task 17).
    ...PURCHASE_TYPES,
    // People core (24dl task 19).
    "susp-open", "susp-signoff", "susp-decline", "susp-takeback",
    "susp-lift", "susp-review", "susp-policy", "net-news-save",
    "net-news-publish", "net-news-unpublish", "net-news-read",
    "net-page-save", "net-page-restore", "net-phone", "dg-starter",
    "dg-rule-add", "dg-rule-edit", "dg-rule-active", "dg-remind",
    "dg-waive", "dg-unwaive", "pt-policy-save", "pt-terms-propose",
    "pt-terms-signoff", "pt-terms-decline", "pt-terms-takeback",
    "pt-cat-save", "pt-cat-assign", "pt-cat-undo", "di-dryrun",
    "di-commit", "di-rollback", "di-rollback-sign", "di-rollback-cancel",
    "di-settings", "tmp-agency-add", "tmp-agency-check",
    "tmp-agency-status", "tmp-worker-add", "tmp-worker-rate",
    "tmp-worker-active", "tmp-place", "tmp-unplace", "tmp-copy-week",
    "tmp-sheet-enter", "tmp-sheet-sign", "tmp-sheet-decline",
    "tmp-sheet-reopen", "tmp-invoice-total", "tmp-invoice-handoff",
    "tmp-invoice-take-back",
    // The talent extras (24dm).
    "talent-switch", "talent-switch-undo",
    "assess-do", "assess-undo", "payprop-book", "payprop-comment",
    "payprop-decide", "payprop-pool-set", "payprop-pool-undo",
    "payprop-prepare", "payprop-submit", "payprop-table-set",
    "payprop-table-undo", "payprop-unbook", "payprop-uncomment",
    "payprop-undecide", "payprop-unprepare", "payprop-unsubmit",
    "succ-do", "succ-undo", "verify-close", "verify-consent",
    "verify-decide", "verify-doc", "verify-open", "verify-result",
    "verify-retention", "verify-send", "verify-signoff", "verify-start",
    "verify-type-add", "verify-type-on", "verify-undo",
    // UX residuals: shell modes, people ideas, flow samples, notice edits.
    "ux-pill", "ux-delegate", "ux-undelegate", "ux-empathy-set",
    "ux-care-add", "ux-care-undo", "flow-sample-load",
    "flow-sample-remove", "resign-change", "resign-change-undo"],
  /** Audit lines written for actions that had none (24ap). */
  audits: ["pay-request", "pay-withdraw", "pay-restore", "fine-decide",
    "fine-undo", "pay-notice-send", "pay-notice-undo",
    "pay-notice-read"],
  stateKeys: ["payNotices", "wpsRoute", "payCorr", "labourRules",
    "partTime", "hireCost", "agentMonths",
    "regRoleSignoffs", "agentSettings",
    "nextAgentSetting", "regRoleEdits", "nextRegRoleEdit", "labour",
    "ledgerLog", "nextLedger", "resignations", "resignMarks", "nextResign",
    "absences", "absenceMarks", "absenceCalls", "absencePolicy",
    "absenceSettings", "absenceSeq", "payables", "assets", "stock",
    "budgets", "runFlow",
    "otherPay", "sales",
    "payPolicy", "shortNotes", "emirati", "gexLog", "nextGex",
    "connLog", "nextConn",
    "booksLog", "nextBooks", "settleDocs", "nextSettleDoc", "hirePol",
    "leaveAdv", "warnCases",
    "warnSettings", "warnSeq", "exitPolicy", "noticeOverrides",
    "secondStepConfig", "secondStepLog", "secondStepChanges",
    "secondStepClock", "nextSecondStep", "photoLog", "residency",
    "notifyEmail", "notifyCards",
    "payElements", "gratAcc", "loanAsk", "bulkExit", "payHist",
    // Payroll depth D.
    "attPay", "resumes", "resumePolicy",
    // Time extras.
    "compOff", "wfhAgent",
    "punchDevices", "devicePunches", "deviceSeq",
    "billLogs", "billSigned", "billDrafts", "billSeq",
    "proFinance", "proHandoffs", "proPayments", "proRenewed",
    "meetings",
    "bankFeed", "bankChan", "taxReturns", "einvoice",
    "insLog", "insNext", "insSched", "insSchedNext", "insViews",
    "insViewsNext", "insRules", "insRulesNext", "insSeats", "insSeatsNext",
    "msgLog", "nextMsg", "removalLog",
    "nextRemoval", "monLog", "nextMon",
    "pension",
    "entities",
    "benchmarks", "postLog", "nextPost", "wfChains", "wfLog", "nextWf",
    "acctGrant", "acctRevoked", "acctChanges", "acctShares",
    "acctComments", "acctResolved", "acctViews", "nextAcct",
    "mmTemplates", "mmBatches", "mmSeq",
    "learnLog", "nextLearn", "engage", "schedAdded", "schedMarks",
    "schedRuns", "schedSeq", "assistLog", "aiSettings", "nextAssist", "r360Log",
    "nextR360",
    "rbuilder",
    "midPolicy", "midChanges", "dedBasis", "runKey", "selPay", "crm",
    "atSettings", "atEntitlements", "atClaims", "atNext", "calsync",
    "dayrulesPolicy", "expPolicy", "expExceptions", "partSettings",
    "partRequests", "staffingVersions", "purchase",
    "suspCases", "suspPolicy", "suspSeq", "dgRules", "dgReminders",
    "dgWaivers", "dgSeq", "netNews", "netPages", "netHidePhone",
    "netSeq", "ptPolicy", "ptChanges", "ptCategories", "ptAssign",
    "diBatches", "diSeq", "diRuns", "diRunSeq", "diSettings",
    "tmpAgencies", "tmpWorkers", "tmpPlaces", "tmpSheets", "tmpInvoices",
    // The talent extras (24dm).
    "talentOn", "talentLog", "nextTalentEdit", "assessLog", "nextAssess",
    "nextPp", "nextSucc", "ppPools", "ppProposals", "ppTable", "succEvents",
    "verifyLog", "verifyNext",
    "resignChanges", "uxPeople", "uxShell", "uxflow"],
  slices: 95,
};

/**
 * A list in the registry's order: the frozen legacy entries first, in
 * their own order, then every other entry sorted by key. A module put in
 * the middle (a new area changes nav order for users) fails this.
 */
function expectLegacyThenSorted(list: readonly string[],
  frozen: readonly string[]): void {
  const legacyHere = frozen.filter((x) => list.includes(x));
  expect(list.slice(0, legacyHere.length)).toEqual(legacyHere);
  const rest = list.slice(legacyHere.length);
  expect(rest.filter((x) => frozen.includes(x))).toEqual([]);
  expect(rest).toEqual([...rest].sort((a, b) => a.localeCompare(b)));
}

/**
 * `list` without the added entries. Modules from parallel branches may
 * land in any order, so the added entries are removed wherever they sit
 * and each must be present; what is left must equal today's list.
 */
function untilAdded<T>(list: readonly T[], added: readonly T[]): T[] {
  for (const a of added) expect(list).toContain(a);
  return list.filter((x) => !added.includes(x));
}

const MODULES = filesUnder("src", [".ts"])
  .filter((f) => f.endsWith("/module.ts"));

describe("the registry equals today's lists", () => {
  it("areas: same ids, same order", () => {
    const all = ALL_AREAS.map((a) => [a.id, a.section, a.group]);
    for (const id of ADDED.areas) {
      expect(all.map((a) => a[0])).toContain(id);
    }
    expect(all.filter((a) => !ADDED.areas.includes(a[0] as string)))
      .toEqual(today.areas);
  });

  it("sections, in the same order", () => {
    expect(untilAdded([...SECTIONS], ADDED.sections as never[]))
      .toEqual(today.sections);
  });

  it("new entries come last: legacy order first, the rest by id", () => {
    expectLegacyThenSorted([...SECTIONS], legacy.SECTIONS);
    expectLegacyThenSorted([...ITEM_TYPES], legacy.ITEM_KINDS);
    // Areas: the nav group of an area is not its file group, so their
    // order is pinned by "areas: same ids, same order" above.
    const r = registry();
    expectLegacyThenSorted(r.notes().filter((n) => n.place === "main")
      .map((n) => n.id), legacy.NOTES_MAIN);
    expectLegacyThenSorted(r.tasks().map((t) => t.id), legacy.TASKS_MAIN);
  });

  it("the order check can fail: a late entry in the middle is caught",
    () => {
      expect(() => expectLegacyThenSorted(["a", "zz", "b", "c"],
        ["a", "b", "c"])).toThrow();
      expect(() => expectLegacyThenSorted(["a", "b", "y", "z"],
        ["a", "b"])).not.toThrow();
    });

  it("views: the same sections have a view", () => {
    expect(Object.keys(VIEWS).sort()).toEqual([...today.views,
      ...ADDED.sections].sort());
  });

  it("item kinds, in the same order, each with a resolver", () => {
    expect(untilAdded([...ITEM_TYPES], ADDED.itemKinds as never[]))
      .toEqual(today.itemTypes);
    expect(Object.keys(registry().resolvers()).sort())
      .toEqual([...today.itemTypes, ...ADDED.itemKinds].sort());
  });

  it("fix kinds: the core ones and the modules' own", () => {
    const kinds = new Set<string>();
    for (const f of ["src/item/types.ts", ...MODULES]) {
      for (const m of readWeb(f).matchAll(/\w+: \{ kind: "([\w-]+)"/g)) {
        kinds.add(m[1] ?? "");
      }
    }
    expect([...kinds].sort()).toEqual([...today.fixKinds,
      ...ADDED.fixKinds].sort());
    const panels = Object.keys(ui().fixes()).sort();
    expect(panels).toEqual(["absence", "commissions", "fleet", "intel",
      "learning", "okr", "rec", "regrole", "resign", "shift", "shortfall",
      "suspension", "tempsheet", "warning"]);
  });

  it("reducers: every action type has the same reducer grouping", () => {
    const reg = registry().slices();
    expect([...reg.reducers.keys()].sort())
      .toEqual([...Object.keys(today.reducers), ...ADDED.reducers].sort());
    const group = (pairs: [string, string][]): string[] => {
      const by = new Map<string, string[]>();
      for (const [type, who] of pairs) {
        by.set(who, [...(by.get(who) ?? []), type]);
      }
      return [...by.values()].map((v) => v.sort().join(",")).sort();
    };
    const old = [...reg.reducers].filter(([t]) =>
      !ADDED.reducers.includes(t));
    expect(group(old.map(([t, s]) => [t, s.id])))
      .toEqual(group(Object.entries(today.reducers)));
    expect(reg.list).toHaveLength(51 + ADDED.slices);
  });

  it("the start state is the same", () => {
    expect(Object.keys(INITIAL).sort()).toEqual([...today.initialKeys,
      ...ADDED.stateKeys].sort());
    const now = JSON.parse(JSON.stringify(INITIAL)) as Record<string,
      unknown>;
    const hashes = Object.fromEntries(Object.entries(now).filter(([k]) =>
      !ADDED.stateKeys.includes(k)).map(([k, v]) =>
      [k, sha256(canonical(v)).slice(0, 40)]));
    expect(hashes).toEqual(today.initial);
  });

  it("audit: every case still has a writer, none has two", () => {
    const text = readWeb("src/demo/audit-actions.ts");
    const a = text.indexOf("export function auditFor");
    const b = text.indexOf("const SANDBOX");
    const switchCases = [...text.slice(a, b).matchAll(/case "([^"]+)":/g)]
      .map((m) => m[1] ?? "");
    const own = [...registry().audit().keys()];
    expect(switchCases.filter((c) => own.includes(c))).toEqual([]);
    const all = new Set([...switchCases, ...own]);
    for (const c of today.auditCases) expect([c, all.has(c)])
      .toEqual([c, true]);
    // The appraisal writer also took the four request-chain types the
    // old fallback (`appr-` prefix) sent to it; they write nothing.
    const extra = [...all].filter((c) => !today.auditCases.includes(c));
    // Two clock types gained a writer in the write-and-reflect audit
    // (24ar); the rest of that audit's lines live in audit-gaps.ts.
    const later = ["clock-pause", "clock-resume"];
    expect(extra.every((c) => c.startsWith("appr-") || later.includes(c) ||
      ADDED.reducers.includes(c) || ADDED.audits.includes(c))).toBe(true);
  });

  it("inbox: same providers, same order", () => {
    const r = registry();
    expect(r.notes().filter((n) => n.place === "main").map((n) => n.id))
      .toEqual(["hiring", "asks", "it", "shifts", "tasks-assigned",
        "tasks-swap", "appraisal", "fleet", "recruiting", "okr",
        // Added with 24aq, 24aw, 24ax and 24bb, after the legacy ones, by id.
        "absence", "assets", "budgets", "crm", "dataimport", "devices",
        "docgaps", "gexport", "hrflags", "insights-alerts", "learning",
        "leaveadv", "ledger",
        "loanask", "meetings", "monitor", "otherpay", "pay", "payables",
        "payrun", "people-expiry", "people-more", "people-requests",
        "peopleterms", "purchase", "resign", "sales", "schedule", "stock",
        "suspension", "tempstaff", "timeoff", "warnings", "workflow"]);
    expect(r.notes().filter((n) => n.place === "lead").map((n) => n.id))
      .toEqual(["messages"]);
    expect(r.tailNotes().map((n) => n.id)).toEqual(["pro"]);
    expect(r.tasks().map((t) => t.id))
      .toEqual(["hiring", "asks", "recruiting", "absence", "assets", "budgets",
        "crm", "dataimport", "docgaps", "emirati",
        "exitdocs", "gexport", "hirepol", "hrflags", "leaveadv", "ledger",
        "loanask", "meetings", "otherpay", "pay", "payables", "payrun",
        "people-expiry", "people-more", "peopleterms", "purchase", "resign",
        "sales", "stock", "suspension", "tempstaff",
        "warnings"]);
  });

  it("demo-data exports: the barrel is frozen", () => {
    // A new data file is imported by its own path
    // (`@payroll/demo-data/<file>`), never added to the barrel.
    expect(Object.keys(demoData).sort()).toEqual(today.demoDataExports);
  });
});

describe("the registry checks itself", () => {
  it("every module is sound and nothing clashes", () => {
    expect(() => registry().check()).not.toThrow();
  });

  it("module ids are the folder names", () => {
    const ids = registry().modules.map((m) => m.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.length).toBe(MODULES.length);
  });

  it("each module declares its types where it declares its data", () => {
    for (const f of MODULES) {
      const text = readWeb(f);
      const list = (key: string): string[] => {
        const m = new RegExp(`${key}: \\[([^\\]]*)\\]`).exec(text);
        return [...(m?.[1] ?? "").matchAll(/"([\w-]+)"/g)]
          .map((x) => x[1] ?? "");
      };
      for (const s of list("sections")) {
        const re = new RegExp(`interface SectionMap \\{ "?${s}"?: true`);
        expect([f, s, re.test(text)]).toEqual([f, s, true]);
      }
      for (const k of list("itemKinds")) {
        const re = new RegExp(`interface ItemKindMap \\{ "?${k}"?: true`);
        expect([f, k, re.test(text)]).toEqual([f, k, true]);
      }
    }
  });

  it("a duplicate is an error that names both owners", () => {
    const two = (a: object, b: object) => buildRegistry([
      defineModule({ id: "a", ...a }), defineModule({ id: "b", ...b })]);
    expect(() => two({ sections: ["x"] }, { sections: ["x"] }).check())
      .toThrow('section "x" is registered by both a and b');
    expect(() => two({ itemKinds: ["k"] }, { itemKinds: ["k"] }).check())
      .toThrow('item kind "k"');
    const s = (id: string, t: string, key: string) => ({ slices: () => [
      slice<{ type: string }>({ id, initial: { [key]: 1 },
        types: { [t]: true }, reduce: (st) => st })] });
    expect(() => two(s("s1", "go", "k1"), s("s2", "go", "k2")).check())
      .toThrow('action type "go"');
    expect(() => two(s("s1", "a1", "same"), s("s2", "a2", "same")).check())
      .toThrow('state key "same"');
    expect(() => buildRegistry([defineModule({ id: "a" }),
      defineModule({ id: "a" })]).check()).toThrow("duplicate module id");
  });

  it("an item kind needs a resolver, and the reverse", () => {
    expect(() => buildRegistry([defineModule({ id: "a",
      itemKinds: ["k"] })]).check()).toThrow('"k" has no resolver');
    expect(() => buildRegistry([defineModule({ id: "a",
      resolvers: () => ({ k: () => null }) })]).check())
      .toThrow('"k" is not a declared item kind');
  });

  it("a new module sorts after the existing ones, and costs no edit", () => {
    const r = buildRegistry([...registry().modules, defineModule({
      id: "zz-new", sections: ["zz"], areas: () => [{ group: "zz",
        areas: [] }] })]);
    expect(r.sections().slice(-1)).toEqual(["zz"]);
    expect(r.sections().filter((x) => !ADDED.sections.includes(x))
      .slice(0, today.sections.length)).toEqual(today.sections);
  });

  it("a view or a fix panel registered twice is an error", () => {
    const v = { views: () => ({ home: () => null }) };
    expect(() => buildUi([{ id: "a", ...v }, { id: "b", ...v }]).views())
      .toThrow('view "home" is registered by both a and b');
  });
});
