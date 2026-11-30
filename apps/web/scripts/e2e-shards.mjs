/**
 * The named groups ("shards") of the Playwright suite. Each runs alone
 * on one worker (`pnpm e2e:shard <name>`), so a 16 GB shared machine is
 * never asked for more than one browser at a time. A spec file may sit
 * in more than one shard only when the shards split it by `grep`
 * (leak-scan, failopen, no-blank-page). The unit test
 * `scripts/e2e-shards.test.mjs` (root) keeps every spec in a shard.
 *
 * Fields: files (spec paths), grep (a title filter), project, env,
 * timeoutMin (the whole shard is stopped after this), group
 * (quick, walks or failopen: what `all` runs, in that order).
 */

const spec = (...names) => names.map((n) => `e2e/${n}.spec.ts`);

const ROLES = ["hr", "gm", "manager", "employee", "it"];
const SIZES = { phone: "428x926", desktop: "1366x768" };

const shard = (name, group, timeoutMin, files, more = {}) =>
  [name, { group, timeoutMin, files, ...more }];

const quick = [
  shard("core", "quick", 20, spec("smoke", "opening", "sign-in-access",
    "seats", "home-me", "w1c-misc", "messages", "safety", "privacy",
    "messaging-channel", "monitoring", "privacy-removal",
    "fix1-consistency", "fix4",
    "action-first", "session-reminder", "arabic-rtl", "entities-chat",
    "waiting-count")),
  shard("pay", "quick", 20, spec("payrun", "pay", "payroll-extras",
    "report-builder", "exppolicy", "airticket",
    "money-roll", "recon", "variable-pay", "expense-chain", "cost-wp12",
    "pdf", "sandbox-ledger", "rule-change", "checks-wp", "pay-chain",
    "ux-pay-items",
    "leave-advance", "pay-elements", "payroll-depth-b",
    "entities-fx", "setup-wps-route", "leaver-pay-depth",
    "recon-payables", "pay-corrections",
    // Payroll depth 2 (task 25).
    "mid-month-change", "deduction-basis", "repeat-safe-run",
    "server-parity", "selective-payments")),
  shard("people", "quick", 25, spec("people-moves", "team", "papers",
    "expiry-papers", "exit-files", "esign-d5", "hiring", "recruiting",
    "talent", "hiring-req",
    "hire-cost", "part-time",
    "labour-rules", "appraisals", "org-grades-bb3", "okr", "learning",
    "policies-h15", "home-people-d", "job-postings", "mail-merge",
    "open-document", "docread", "entities-group", "entities-moves",
    "ats-depth", "engage", "review360", "ux-people-lifecycle",
    "ux-people-ideas", "talentx-switch",
    "talentx-assess", "talentx-verify", "talentx-succession",
    "talentx-payprop")),
  shard("requests", "quick", 25, spec("ask-words", "asks-bb1",
    "requests-wp14", "it-requests", "waiting-count", "pro-share",
    "pro-transaction", "ops-bb4", "audit-room", "accountant-workspace",
    "audit-grows", "workflow-builder", "assist", "assist-ai", "ux-flow",
    "ux-shell-modes", "waiting-count")),
  shard("time", "quick", 20, spec("time", "time-finish", "shifts", "clock",
    "shift-rotation",
    "planning-wp25", "fleet", "compoff-bradford",
    "wfh-agent", "punch-devices", "devices", "billing", "dayrules",
    "staffing", "partleave", "calsync",
    // Attendance in pay and back from long leave (payroll depth D).
    "attendance-pay", "meetings")),
  shard("intel", "quick", 25, spec("intel-governance-seats",
    "intel-governance", "intel-ops", "intel-pay", "intel-people",
    "intel-workforce", "emirati", "insights", "insights-deep",
    "pension-dews", "pension-gcc",
    "pay-benchmarks",
    // The intelligence ideas of task 35 (30 Nov): desk modules.
    "desk-midday", "desk-residence", "desk-cashflow", "desk-remit",
    "desk-focus", "desk-space", "desk-quota", "desk-hiroi",
    "desk-dupwork", "desk-building", "desk-ctflags", "desk-policygap",
    "desk-ipleak")),
  shard("reports", "quick", 20, spec("reports-wp7", "dashboards-d3",
    "data-display",
    "explain-figures", "verify-wp27", "sweep-wp19-reports",
    "scheduled-reports")),
  shard("ui-conformance", "quick", 20, spec("ui-conformance")),
  shard("setup", "quick", 15, spec("setup-access", "setup-erp",
    "setup-rules", "setup-structure", "connectors")),
  shard("sweeps", "quick", 20, spec("sweep-people", "sweep-wp19-more")),
  shard("blank-ratchet", "quick", 30, spec("blank-pages")),
  shard("session", "quick", 10, spec("session-reminder")),
  shard("resign", "quick", 15, spec("resign", "exit-settlement",
    "exit-sign")),
  shard("bulk", "quick", 15, spec("bulk-settle")),
  shard("ledger", "quick", 20, spec("ledger", "ledger-export", "bank-feed",
    "tax-returns", "books")),
  shard("payables", "quick", 20, spec("payables", "red-flags", "stock",
    "stock-depth", "assets", "budgets", "sales", "bank-channel",
    // Purchase hands its matched bill to Payables (task 17).
    "purchase", "demo-claims")),
  shard("einvoice", "quick", 15, spec("einvoice-readiness")),
  shard("crm", "quick", 15, spec("crm")),
  shard("warnings", "quick", 15, spec("warnings", "er-sick-misconduct",
    "demo-warnings", "demo-settlement", "demo-entities")),
  shard("security-platform", "quick", 25, spec("second-step",
    "photo-privacy", "residency", "config-versions", "notify-email",
    "notify-cards", "security-review")),
  shard("people-core", "quick", 25, spec("peopleterms", "dataimport",
    "suspension", "tempstaff", "docgaps", "intranet")),
  shard("golden", "quick", 25, spec("golden-text"),
    { project: "desktop" }),
  // The phone matrix's known-answer checks and a smoke walk; the whole
  // matrix is `pnpm e2e:devices` (e2e/devices/run.mjs), not a shard.
  shard("devices", "quick", 10, spec("devices"), { project: "desktop" }),
  shard("scenarios", "quick", 20, spec("scenario-month", "scenario-flows",
    "scenario-journeys")),
];

const walks = [
  shard("nodead-bell", "walks", 20, spec("no-dead-bell")),
  shard("nodead-clicks", "walks", 75, spec("no-dead-clicks")),
  shard("nodead-dashboards", "walks", 20, spec("no-dead-dashboards")),
  shard("nodead-home", "walks", 25, spec("no-dead-home")),
  shard("leak-bank-hidden", "walks", 60, spec("leak-scan"),
    { grep: "no amount shows while hidden: [a-z_]+$",
      project: "desktop" }),
  shard("leak-bank-action", "walks", 60, spec("leak-scan"),
    { grep: "no amount shows after an action while hidden: [a-z_]+$",
      project: "desktop" }),
  ...["najma", "mirsal", "elnilein"].map((t) => shard(`leak-${t}`, "walks",
    45, spec("leak-scan"), { grep: `while hidden: ${t},`,
      project: "desktop" })),
  // The LEDGER 24v ratchet: every route of every seat shows something.
  shard("blank-ratchet", "walks", 40, spec("blank-pages"),
    { project: "desktop" }),
  shard("blank-bank", "walks", 40, spec("no-blank-page"),
    { grep: "bank, ", project: "desktop" }),
  ...["najma", "mirsal", "elnilein"].map((t) => shard(`blank-${t}`,
    "walks", 40, spec("no-blank-page"), { grep: `${t}, `,
      project: "desktop" })),
];

/** One shard per role and size: each is hours as one test, minutes as
 * chunks, and resumes from its progress file. */
const failopen = [
  shard("failopen-weak-graphics", "failopen", 10, spec("failopen"),
    { grep: "weak graphics", project: "desktop" }),
  ...ROLES.flatMap((role) => Object.entries(SIZES).map(([size, wh]) =>
    shard(`failopen-${role}-${size}`, "failopen", role === "hr" ||
      role === "gm" ? 90 : 45, spec("failopen"), {
      grep: `fail-open absent ${role} ${wh}`, project: "desktop",
      env: { FAILOPEN_ROLES: role, FAILOPEN_SIZES: wh },
    }))),
];

export const SHARDS = Object.fromEntries([...quick, ...walks, ...failopen]);
export const GROUPS = ["quick", "walks", "failopen"];
