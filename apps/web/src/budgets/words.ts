import { useLocale } from "../i18n/LocaleProvider";
import { AR } from "./wordsAr";

/**
 * Every word on the Budgets screens, in English and Arabic, here and not
 * in the shared catalogue (the module owns its own text). Decisions are
 * "sign off" and "decline", never "approved". A budget is a plan: nothing
 * here posts to the ledger, and the words never say it does.
 */
// NEEDS NATIVE REVIEW: the Arabic (wordsAr.ts) is authored by Claude and
// checked by the advisor method, not native reviewed.
export const EN = {
  loading: "Loading the budgets",
  "who.team": "Finance team",
  "tab.label": "Budgets", "tab.home": "Overview", "tab.plan": "Budgets",
  "tab.actual": "Against actual", "tab.approval": "Sign-off and rules",
  "na.title": "Not available",
  "na.body": "Budgets are for HR and the General manager, and for the " +
    "finance seats. Your seat does not open them.",
  "bs.all": "All", "bs.draft": "Draft", "bs.waiting": "Waiting for sign-off",
  "bs.signed-off": "Signed off", "bs.superseded": "Superseded",
  "bs.declined": "Declined",
  "rd.favourable": "Favourable", "rd.adverse": "Adverse",
  "rd.level": "On budget", "rd.none": "No actuals yet",
  "rs.given": "Given", "rs.waiting": "Waiting for sign-off",
  "rs.declined": "Declined",
  "kind.expense": "expense", "kind.income": "income",
  m1: "Jan", m2: "Feb", m3: "Mar", m4: "Apr", m5: "May", m6: "Jun",
  m7: "Jul", m8: "Aug", m9: "Sep", m10: "Oct", m11: "Nov", m12: "Dec",
  "ov.title": "Budgets",
  "ov.intro": "Plan a year by cost centre and account, have a second " +
    "person sign it off, and watch it against what the ledger holds.",
  "ov.inForce": "Budget in force",
  "ov.inForceNote": "The latest signed-off version for this year",
  "ov.versions": "Versions", "ov.versionsNote": "Every version, any state",
  "ov.waiting": "Waiting for your sign-off",
  "ov.waitingNote": "Budgets and reasons that a second person must sign",
  "ov.missing": "Variances without a reason",
  "ov.missingNote": "Open Against actual to count them",
  "ov.steps": "How a budget travels",
  "ov.s1": "Start a version for the year. A new version begins as a copy " +
    "of the one in force.",
  "ov.s2": "Pick a cost centre, then enter the months for each account. " +
    "Fill the year evenly, or copy last year.",
  "ov.s3": "Send it for sign-off. A different person signs it off, and " +
    "it becomes the budget in force; the version before it is superseded.",
  "ov.s4": "Against actual lays the budget beside what the ledger holds, " +
    "month by month and to date.",
  "ov.s5": "Where a line differs by more than the rule, a person records " +
    "the reason. Older reasons stay as a history.",
  "ov.honest": "A budget is a plan. It posts no journal and changes no " +
    "figure in the books: the ledger is only read.",
  "plan.title": "Budgets", "plan.back": "Back to budgets",
  "plan.intro": "A budget for a financial year is a grid of cost centre, " +
    "account and twelve months. A signed-off budget is read only; a change " +
    "is a new version.",
  "plan.hiring": "This is the company budget. The hiring budget in " +
    "Hiring is a separate thing and is not changed here.",
  "plan.year": "Financial year", "plan.start": "Start a new version",
  "plan.started": "A new draft version was started",
  "plan.openExists": "A version for {year} is already open: version " +
    "{version}. Finish or take back that one first.",
  "plan.openIt": "Open it", "plan.filter": "Show budgets",
  "plan.none": "No budget in this state.", "plan.gone": "This budget is " +
    "not on file.",
  "plan.heading": "Budget {year}, version {version}",
  "plan.preparedBy": "Prepared by {name}, {day}.",
  "plan.signedBy": "Signed off by {name}, {day}.",
  "plan.declinedBy": "Declined by {name}, {day}.",
  "plan.reason": "Reason: {text}",
  "plan.superseded": "A later version has been signed off, so this one is " +
    "kept for the record only.",
  "plan.readOnly": "This is the budget in force. It is read only: to " +
    "change it, start a new version and have it signed off.",
  "plan.noPay": "Pay accounts are left out of what you see here and of " +
    "every total: pay figures are for those who may view pay cost.",
  "tot.grand": "Total of the year:", "tot.byCc": "By cost centre",
  "tot.byAcct": "By account",
  "grid.title": "Lines of a cost centre", "grid.cc": "Cost centre",
  "grid.account": "Account", "grid.pick": "Pick an account",
  "grid.add": "Add the account", "grid.noRows": "No lines for this cost " +
    "centre yet.",
  "grid.rowTotal": "Year total", "grid.annual": "Year total to share",
  "grid.fill": "Fill the year evenly", "grid.remove": "Remove the line",
  "grid.copyLast": "Copy from last year",
  "grid.save": "Save this cost centre", "grid.saved": "Cost centre saved",
  "grid.err": "Enter each month as an amount with a point, for example " +
    "1250.50.",
  "act.send": "Send for sign-off", "act.sent": "Sent for sign-off",
  "act.discard": "Discard the draft", "act.discarded": "Draft discarded",
  "act.takeBack": "Take back", "act.takenBack": "Taken back",
  "act.waitingNote": "This version waits for a second person to sign it " +
    "off. You prepared it, so you cannot.",
  "act.signOff": "Sign off", "act.decline": "Decline",
  "act.declineWhy": "Reason (needed to decline)",
  "act.declineTitle": "Decline this budget",
  "act.declineSubmit": "Decline the budget",
  "rsn.declineTitle": "Decline this reason",
  "rsn.declineSubmit": "Decline the reason",
  "act.signedOff": "Signed off", "act.declined": "Declined",
  "act.newVersion": "Start a new version",
  "act.newVersionNote": "The new draft begins as a copy of this one.",
  "act.title": "Budget against actual",
  "act.drill": "Budget against actual: {name}",
  "act.back": "Back to Budget against actual",
  "act.period": "As at {date}, budget {year} version {version}, year to " +
    "date",
  "act.noBudget": "No budget for {year} is signed off yet, so there is " +
    "nothing to lay against the ledger.",
  "act.figure": "Variance to date", "act.company": "Company total",
  "act.expenses": "Expenses", "act.incomeWord": "Income",
  "act.kind": "Show",
  "act.totalVar": "Total variance",
  "act.restricted": "Restricted: pay cost",
  "act.missing": "Reason missing", "act.given": "Reason given",
  "act.noNeed": "No reason needed",
  "act.convention": "A positive variance is favourable. For an expense " +
    "it is the budget minus the actual (spent less than planned); for " +
    "income it is the actual minus the budget (earned more than " +
    "planned). A negative variance is adverse. The percentage is the " +
    "variance over the budget.",
  "act.forecastRule": "Budget to date counts from the first month the " +
    "books hold an actual for the line; a line with none reads No " +
    "actuals yet and is left out of the variance. Full-year forecast = " +
    "the budget before that month, the actual since, and the budget for " +
    "the months still to come. Actuals are what the ledger holds: " +
    "expense is debit minus credit, income is credit minus debit.",
  "col.cc": "Cost centre", "col.account": "Account",
  "col.budget": "Budget to date", "col.actual": "Actual to date",
  "col.var": "Variance to date", "col.pct": "Variance %",
  "col.reading": "Reading", "col.varMtd": "Variance this month",
  "col.forecast": "Full-year forecast", "col.reason": "Reasons",
  "miss.title": "Reason missing: {n}",
  "miss.rule": "A line needs a reason when something is posted to it and " +
    "its variance this month or to date is over {pct} percent and over " +
    "the minimum amount. Set both under Sign-off and rules.",
  "miss.none": "Every line over the threshold has a reason for this month.",
  "rsn.title": "Reason for a variance", "rsn.gone": "This line is not in " +
    "the budget or the ledger.",
  "rsn.heading": "{cc}: {account}",
  "rsn.have": "A reason is on file for this month.",
  "rsn.need": "This line is over the threshold and has no reason for " +
    "this month.",
  "rsn.noNeed": "This line is within the threshold, or nothing is posted " +
    "to it yet. A reason is optional.",
  "rsn.text": "Reason (at least 3 characters)",
  "rsn.second": "A second person signs the reason off before it counts.",
  "rsn.add": "Add the reason", "rsn.added": "Reason added",
  "rsn.addedWaiting": "Reason added: it waits for a second person",
  "rsn.history": "Reasons, newest first",
  "rsn.none": "No reason has been given for this line.",
  "rsn.by": "{name}, {day}, for {period}",
  "apr.title": "Budget sign-off and rules",
  "apr.intro": "What waits for you to sign off, and the rules that decide " +
    "when a variance needs a reason.",
  "apr.budgets": "Budgets waiting for you",
  "apr.none": "No budget waits for your sign-off.",
  "apr.mine": "{n} more waiting for the other person to sign off.",
  "apr.reasons": "Reasons waiting for you",
  "apr.noReasons": "No reason waits for your sign-off.",
  "rules.title": "Variance rules",
  "rules.intro": "A line needs a reason when its variance is over both " +
    "numbers below, this month or to date.",
  "rules.pct": "Percent of the budget (1 to 100)",
  "rules.min": "Least difference that needs a reason",
  "rules.second": "A second person signs a reason off before it counts",
  "rules.save": "Save the rules", "rules.saved": "Rules saved",
  "rules.err": "Use a whole percent from 1 to 100 and an amount with a " +
    "point.",
  "ex.scope": "Company budget",
  "ex.fromBudget": "The budget",
  "ex.fromLedger": "The budget and the ledger",
  "ex.rowTitle": "Year total of a line", "ex.rowTotal": "Year total",
  "ex.rowSummary": "The twelve months of this line added together.",
  "ex.ccTitle": "Total of a cost centre", "ex.acctTitle": "Total of an " +
    "account", "ex.total": "Total",
  "ex.totalSummary": "Every line added together, in the budget's own " +
    "figures.",
  "ex.ruleTotal": "A total is the sum of its months or lines, in whole " +
    "fils; nothing is rounded.",
  "ex.actSummary": "The budget laid beside what the ledger holds.",
  "ex.budget": "Budget to date", "ex.actual": "Actual to date",
  "ex.budgetYtd": "Budget to date", "ex.actualYtd": "Actual to date",
  "ex.varYtd": "Variance to date", "ex.varMtd": "Variance this month",
  "ex.forecast": "Full-year forecast", "ex.budgetLeft": "Budget for the " +
    "months still to come",
  "ex.budgetBefore": "Budget for the months before the books hold an " +
    "actual",
  "ex.ruleFrom": "Budget to date is the sum of the months from the first " +
    "month the books hold an actual for the line to this month, in whole " +
    "fils.",
  "ex.ruleActual": "The actual is what the ledger's journals hold for " +
    "this line: expense is debit minus credit, income is credit minus " +
    "debit.",
  "ex.ruleVar": "Variance is favourable when positive: budget minus " +
    "actual for an expense, actual minus budget for income.",
  "ex.ruleForecast": "The forecast is the budget before the books hold " +
    "an actual, the actual since, and the budget for the months still " +
    "to come.",
} as const;

export type WordKey = keyof typeof EN;
export type Vars = Record<string, string | number>;
export type Say = (k: WordKey, v?: Vars) => string;

export const MONTH_KEYS: readonly WordKey[] = ["m1", "m2", "m3", "m4", "m5",
  "m6", "m7", "m8", "m9", "m10", "m11", "m12"];

function fill(text: string, v: Vars): string {
  return text.replace(/\{(\w+)\}/g, (all, name: string) =>
    v[name] === undefined ? all : String(v[name]));
}

export const sayIn = (lang: "en" | "ar"): Say => (k, v = {}) =>
  fill((lang === "ar" ? AR : EN)[k] ?? k, v);

/** The module's words in the page's language. */
export function useWords(): Say {
  return sayIn(useLocale().lang);
}
