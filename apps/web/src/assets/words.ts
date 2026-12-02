import { useLocale } from "../i18n/LocaleProvider";
import { AR } from "./words-ar";

/**
 * Every word on the Fixed assets screens, in English and Arabic, here and
 * not in the shared catalogue (the module owns its own text). Decisions
 * are "sign off", "post" and "decline", never "approved". Nothing here
 * says a tax authority accepts anything; the method is stated plainly.
 */
export const EN = {
  cancel: "Cancel",
  "who.team": "Finance team",
  "tab.label": "Fixed assets",
  "tab.register": "Register", "tab.categories": "Categories",
  "tab.run": "Depreciation run", "tab.report": "Report",
  "na.title": "Not available",
  "na.body": "Fixed assets are for HR and the General manager, and for " +
    "the finance seats. Your seat does not open them.",
  "act.signOff": "Sign off and post", "act.decline": "Decline",
  "act.edit": "Edit", "act.takeBack": "Take back",
  "act.dispose": "Dispose of this asset",
  "method.name": "Straight line, monthly.",
  "method.formula": "Each month charges (cost less residual value) divided " +
    "by the life in months, in whole fils, rounded down.",
  "method.rounding": "Rounding rule, final-month remainder: the last " +
    "month takes what is left, so the total depreciation equals cost less " +
    "residual value exactly.",
  "method.start": "Depreciation starts in the month of acquisition (a " +
    "full month, whatever the day). A disposal month carries a full month " +
    "too; nothing is charged after the life ends or after the month of " +
    "disposal.",
  "method.sold": "Sold", "method.scrapped": "Scrapped",
  "sf.all": "All", "sf.inuse": "In use", "sf.full": "Fully depreciated",
  "sf.disposed": "Disposed",
  "rs.open": "Not run", "rs.waiting": "Waiting for sign-off",
  "rs.posted": "Posted", "rs.declined": "Declined",
  "rs.withdrawn": "Taken back",
  "cs.waiting": "Waiting for sign-off", "cs.signed-off": "Signed off",
  "cs.declined": "Declined", "cs.withdrawn": "Taken back",
  "reg.title": "Fixed assets",
  "reg.intro": "What the company owns: laptops, vehicles, furniture. " +
    "Adding an asset posts its cost; each month's run posts depreciation; " +
    "a disposal posts the gain or loss. Nothing is ever deleted.",
  "reg.cost": "Cost", "reg.acc": "Accumulated depreciation",
  "reg.nbv": "Net book value", "reg.count": "Assets held",
  "reg.add": "Add an asset", "reg.filter": "Show",
  "reg.none": "No asset in this list.",
  "reg.acquired": "acquired {day}", "reg.broughtForward": "brought forward",
  "reg.nbvShort": "Net book value",
  "asset.gone": "That asset is not in the register.",
  "asset.back": "All fixed assets",
  "asset.cost": "Cost", "asset.residual": "Residual value",
  "asset.months": "{n} months", "asset.monthly": "Monthly charge",
  "asset.finalMonth": "(final month takes the remainder:",
  "asset.addedBy": "Added by", "asset.opening": "Opening balance",
  "asset.openingNote": "Accumulated depreciation brought forward as at " +
    "30 September 2026, from before the ledger started. The ledger holds " +
    "it as a demo opening journal.",
  "asset.acc": "Accumulated depreciation", "asset.nbv": "Net book value",
  "asset.disposed": "Disposal",
  "asset.schedule": "Depreciation schedule",
  "asset.scheduleNote": "Every month of the asset's life, with the net " +
    "book value at its end.",
  "asset.journals": "Where it shows in the ledger",
  "asset.noAcq": "This asset is from before the ledger started, so its " +
    "purchase posted nothing: its cost and depreciation to date are in " +
    "the books as a demo opening journal. Its depreciation posts from " +
    "October 2026.",
  "asset.acqJournal": "Acquisition journal",
  "asset.dispJournal": "Disposal journal",
  "asset.matchNote": "The cost is capitalised against Accrued expenses. " +
    "A person matches the supplier bill to it; this register does not.",
  "asset.inRun": "Depreciation posted in the run for {month}",
  "asset.history": "History",
  "asset.reverseNote": "A posted run is only undone by reversing its " +
    "journal in the ledger. The register keeps the month as run.",
  "hist.added": "Added by {who} on {day}.",
  "hist.run": "Depreciation for {month} posted; signed off by {who}.",
  "hist.disposed": "Disposed of by {who}, dated {day}.",
  "form.addTitle": "Add a fixed asset", "form.editTitle": "Edit an asset",
  "form.addNote": "Straight line, monthly. The category fills in the life " +
    "and residual value; change them if this asset differs.",
  "form.editNote": "Change the description, location and supplier, or " +
    "the figures while no depreciation has been run for this asset.",
  "form.lockedNote": "Only the description, location and supplier can " +
    "change now: the figures are fixed once depreciation has been run, " +
    "for a brought-forward asset, and while a run waits.",
  "form.costLocked": "The cost, residual value, life, category and date " +
    "are fixed.",
  "form.tag": "Tag", "form.category": "Category",
  "form.description": "Description", "form.acquired": "Acquisition date",
  "form.life": "Life in months", "form.cost": "Cost",
  "form.residual": "Residual value", "form.location": "Location or custodian",
  "form.supplier": "Supplier",
  "form.preview": "Over {n} months the monthly charge is",
  "form.previewLast": "and the final month takes",
  "form.postNote": "Adding the asset posts one journal: debit the " +
    "category's cost account, credit 2020 Accrued expenses.",
  "form.add": "Add the asset", "form.save": "Save",
  "form.added": "The asset was added", "form.saved": "The asset was saved",
  "form.badFigure": "Enter the amounts as numbers, such as 4500.00.",
  "disp.title": "Dispose of {tag}",
  "disp.intro": "Record a sale or a scrapping. Depreciation up to the " +
    "disposal month must be posted first. The asset stays in the " +
    "register, marked disposed, with its result.",
  "disp.date": "Disposal date", "disp.method": "Method",
  "disp.proceeds": "Proceeds", "disp.by": "Recorded by",
  "disp.nbvNow": "Net book value now:",
  "disp.wouldGain": "A gain of", "disp.wouldLoss": "A loss of",
  "disp.gain": "Gain on disposal", "disp.loss": "Loss on disposal",
  "disp.postNote": "This posts one journal: debit cash for the proceeds " +
    "and accumulated depreciation, credit the cost, and the difference to " +
    "4910 Gain on disposal or 6140 Loss on disposal.",
  "disp.save": "Record the disposal",
  "disp.done": "The disposal was recorded",
  "cat.title": "Asset categories",
  "cat.intro": "The useful life and residual percentage each category " +
    "starts with. Straight line, monthly, for all of them.",
  "cat.accounts": "Cost and accumulated accounts",
  "cat.residualPct": "Residual value, percent of cost",
  "cat.state": "Setting", "cat.default": "Default", "cat.changed":
    "Changed", "cat.waiting": "Change waiting",
  "cat.affects": "A change affects assets added afterwards. It never " +
    "touches an asset already in the register, or a run already made.",
  "cat.waitingNote": "{who} asks to set {cat} to {life} months and " +
    "{pct} percent residual.",
  "cat.notYours": "A second person signs this off.",
  "cat.askTitle": "Ask for a change",
  "cat.reason": "Reason", "cat.ask": "Ask for the change",
  "cat.asked": "The change waits for a second person",
  "cat.history": "Changes so far", "cat.noHistory": "No change yet.",
  "cat.line": "{life} months, {pct} percent residual",
  "cat.by": "Asked by {who}, {day}.", "cat.decided": "Decided by {who}, " +
    "{day}.",
  "run.title": "Depreciation run",
  "run.intro": "One journal a month: debit 6130 Depreciation, credit each " +
    "category's accumulated depreciation. Months run in order, each once. " +
    "A second person signs the run off before it posts.",
  "run.assetsN": "{n} assets",
  "run.run": "Run {month}", "run.open": "Open the run",
  "run.orderNote": "Run the earlier month first.",
  "run.prepared": "The run waits for a second person to sign it off",
  "run.all": "Every run", "run.none": "No run yet.",
  "run.by": "Prepared by {who}, {day}.",
  "run.gone": "That run is not here.", "run.back": "All runs",
  "run.heading": "Depreciation run for {month}",
  "run.preparedBy": "Prepared by", "run.journalDate": "Journal date",
  "run.decidedBy": "Decided by", "run.reason": "Reason",
  "run.total": "Total depreciation", "run.asset": "Asset",
  "run.journal": "The journal this run posts",
  "run.waitingNote": "Nothing is posted yet. {who} prepared this run; a " +
    "different person signs it off, or {who} may take it back.",
  "run.declineWhy": "Reason, if you decline",
  "run.declineTitle": "Decline this depreciation run",
  "run.declineSubmit": "Decline the run",
  "cat.declineTitle": "Decline this category change",
  "cat.declineSubmit": "Decline the change",
  "run.notYours": "You prepared this run, so a colleague signs it off.",
  "run.posted": "The run was signed off and posted",
  "run.declined": "The run was declined",
  "run.postedNote": "Posted. A posted run is only undone by reversing " +
    "its journal in the ledger.",
  "run.reversed": "Posted, and its journal has been reversed in the " +
    "ledger. The register still counts this month as run.",
  "sch.month": "Month", "sch.charge": "Charge",
  "sch.acc": "Accumulated", "sch.nbv": "Net book value",
  "sch.state": "State", "sch.run": "Posted", "sch.waiting": "Waiting",
  "sch.notRun": "Not yet run", "sch.before": "Before the ledger",
  "sch.opening": "Opening balance, {from} to {to}",
  "sch.broughtForward": "Brought forward",
  "jr.account": "Account", "jr.debit": "Debit", "jr.credit": "Credit",
  "jr.open": "Open this journal in the ledger",
  "rep.title": "Fixed asset register",
  "rep.period": "As at {day}",
  "rep.note": "Straight line, monthly. Figures are as posted: months not " +
    "yet run are not in them.",
  "rep.total": "Total", "rep.byAsset": "By asset",
  "rep.disposals": "Disposals", "rep.noDisposals": "No asset has been " +
    "disposed of.",
  "rep.col.category": "Category", "rep.col.cost": "Cost",
  "rep.col.acc": "Accumulated depreciation", "rep.col.nbv": "Net book value",
  "rep.col.openAcc": "Of which brought forward",
  "rep.col.tag": "Tag", "rep.col.description": "Description",
  "rep.col.status": "Status", "rep.col.result": "Gain or loss",
  "rep.col.openCost": "Brought-forward cost",
  "rep.col.ledgerCost": "Cost in the ledger",
  "rep.col.ledgerAcc": "Depreciation in the ledger",
  "rep.unrun": "{n} month(s) of depreciation are worked out but not yet " +
    "run:",
  "rep.agree": "Agreement with the ledger",
  "rep.agreeNote": "Brought-forward assets are from before the ledger's " +
    "window: they are in the books as demo opening journals, and their " +
    "cost and opening depreciation are shown apart. The whole register " +
    "equals the trial balance for the cost and accumulated depreciation " +
    "accounts.",
  "explain.convention": "The register's own method, stated on the page",
  "explain.scope": "Straight line, monthly, in whole fils",
  "explain.notTax": "No tax rule is applied; this is the accounting " +
    "charge only.",
  "explain.accTitle": "Accumulated depreciation",
  "explain.accLabel": "Accumulated depreciation",
  "explain.accSummary": "The opening balance plus every month posted.",
  "explain.accTotal": "Accumulated depreciation",
  "explain.opening": "Opening balance brought forward",
  "explain.runStep": "Depreciation for {month}",
  "explain.cost": "Cost", "explain.residual": "Residual value",
  "explain.life": "Life", "explain.months": "{n} months",
  "explain.monthly": "Monthly charge",
  "explain.nbvTitle": "Net book value", "explain.nbvLabel": "Net book value",
  "explain.nbvSummary": "Cost less the depreciation posted so far.",
  "explain.sumSummary": "The sum of the parts below.",
  "explain.wholeRegister": "The whole register",
  "explain.runTitle": "Depreciation for {month}",
  "explain.runLabel": "Total depreciation",
  "explain.runSummary": "Each asset's monthly charge, added up.",
  "explain.assets": "Assets charged", "explain.nAssets": "{n} assets",
  "explain.dispTitle": "Result of the disposal",
  "explain.dispSummary": "Proceeds less the net book value at disposal.",
  "explain.gain": "Gain", "explain.loss": "Loss",
  "explain.proceeds": "Proceeds",
  "explain.fromRegister": "Fixed asset register",
  "explain.fromFormula": "Straight-line formula",
  "explain.fromDisposal": "The disposal record",
  "explain.fromRuns": "Posted depreciation runs",
  "why.bad-tag": "The tag needs 1 to 20 capital letters, digits or " +
    "hyphens, such as FA-0005.",
  "why.tag-taken": "That tag is already used by another asset. Tags are " +
    "unique.",
  "why.no-description": "Describe the asset.",
  "why.bad-category": "Choose a category.",
  "why.bad-date": "Enter a valid date.",
  "why.future-date": "The date is after today's date in the demo.",
  "why.bad-cost": "Enter a cost above zero.",
  "why.bad-residual": "The residual value must be an amount no higher " +
    "than the cost.",
  "why.bad-life": "The life must be a whole number of months, from 1 to " +
    "600.",
  "why.closed-month": "That month is closed in the ledger, so nothing " +
    "can be dated in it.",
  "why.soft-closed-month": "That month is soft-closed in the ledger. A " +
    "person who holds the close-period right must reopen it first.",
  "why.no-open-month": "The ledger has no open month to take this.",
  "why.run-waiting": "A depreciation run is waiting for sign-off. Settle " +
    "it first: sign it off, decline it or take it back.",
  "why.month-run": "Depreciation has already been posted for that " +
    "month, so an asset acquired in it would never be charged.",
  "why.not-found": "That record is not there.",
  "why.disposed": "This asset has been disposed of. Its record is kept " +
    "and cannot change.",
  "why.locked": "The cost, life, residual value, category and date cannot " +
    "change once depreciation has been run, or for a brought-forward asset.",
  "why.not-waiting": "That run is no longer waiting for sign-off.",
  "why.same-person": "The person who prepared the run cannot sign it " +
    "off. Ask a colleague.",
  "why.need-reason": "Give a reason of at least three characters.",
  "why.month-done": "That month already has a run, waiting or posted.",
  "why.out-of-order": "Months run in order. Post the earlier month first.",
  "why.after-today": "The disposal date is after today's date in the demo.",
  "why.nothing": "Nothing is left to depreciate in that month, so there " +
    "is no run to make.",
  "why.unrun-months": "Depreciation up to the disposal month must be run " +
    "and signed off first. Months to run:",
  "why.before-acquired": "The disposal date is before the acquisition " +
    "date.",
  "why.seeded": "A brought-forward asset cannot be disposed of here: its " +
    "cost and opening depreciation were never posted to this ledger.",
  "why.bad-proceeds": "Enter the proceeds as an amount (zero is allowed).",
  "why.bad-method": "Choose sold or scrapped.",
  "why.change-waiting": "A change to this category is already waiting for " +
    "sign-off.",
  "why.same-setting": "That is what the category already uses.",
  "why.bad-pct": "The residual percentage is a whole number from 0 to 90.",
} as const;

export type WordKey = keyof typeof EN;
export type Vars = Record<string, string | number>;
export type Say = (k: WordKey, v?: Vars) => string;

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
