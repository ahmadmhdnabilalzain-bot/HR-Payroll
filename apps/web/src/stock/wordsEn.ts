export const BASE_EN = {
  cancel: "Cancel", loading: "Loading stock",
  "who.team": "Finance team",
  "na.title": "Not available",
  "na.body": "Stock is for HR and the General manager, and for the " +
    "finance seats. Your seat does not open it.",
  "tab.label": "Stock", "tab.home": "Overview", "tab.items": "Items",
  "tab.movements": "Movements", "tab.low": "Low stock",
  "tab.valuation": "Valuation",
  "method.line": "Valuation method: weighted average cost. The average " +
    "cost is recalculated on every stock in, stock out leaves at the " +
    "current average, and {rounding}.",
  "method.rounding": "any half fil is rounded up to the next whole fil " +
    "(round half up)",
  "ov.title": "Stock",
  "ov.intro": "Items kept in warehouses, locations and bins, how stock " +
    "moves between them, what is held back, what is running low and " +
    "what it is worth, at cost.",
  "ov.items": "Items", "ov.itemsNote": "With a unit, a category and a " +
    "reorder level",
  "ov.low": "Low stock", "ov.lowNote": "At or below the reorder level",
  "ov.moves": "Movements", "ov.movesNote": "In, out and adjustments",
  "ov.value": "Stock value", "ov.valueNote": "At cost, as at today, " +
    "in places and in transit",
  "ov.places": "Locations", "ov.placesNote": "Warehouses, locations " +
    "and bins",
  "ov.transit": "In transit", "ov.transitUnits": "{n} units",
  "ov.transitNote": "Left a place, not yet received",
  "ov.held": "Held", "ov.heldNote": "Units kept back by live holds",
  "ov.counts": "Open counts", "ov.countsNote": "Counting, not yet " +
    "reconciled",
  "ov.setting": "Company setting: valuation method",
  "ov.settingBody": "Weighted average cost. Every stock in adds its units " +
    "and its value, and the average cost is worked out again from what " +
    "is on hand. Every stock out leaves at the current average, so the " +
    "value left is never below zero. Fils: {rounding}.",
  "ov.settingNote": "The average is kept for each item at each place. " +
    "Stock in transit keeps the value it left with.",
  "ov.steps": "How stock travels",
  "ov.s1": "Add an item with its code, unit of measure, category and " +
    "reorder level. Stock is held per warehouse, location and bin.",
  "ov.s2": "Record stock in when goods arrive, with a supplier or " +
    "opening reference and the cost of each unit. Stock out leaves at " +
    "the average cost of that place.",
  "ov.s3": "Move stock between places with a transfer. It is in transit " +
    "from the day it leaves until the other place receives it.",
  "ov.s4": "A hold keeps units back for an order or a job, and stock " +
    "out cannot take them. A count freezes a place, and what is found " +
    "is reconciled against the movements since the freeze.",
  "ov.s5": "Adjust for a loss or damage, always with a reason. A " +
    "movement is never deleted: take it back with a reason and a " +
    "counter-movement is added.",
  "ov.honest": "Stock in is booked as goods received (Accrued expenses), " +
    "to be matched when the supplier bill is booked. Nothing here is a " +
    "decision in the inbox of decisions.",
  "items.title": "Stock items",
  "items.intro": "Each item has a unique code, a unit of measure and a " +
    "reorder level. Quantity and cost come from its movements.",
  "items.add": "Add an item", "items.addTitle": "Add a stock item",
  "items.editTitle": "Edit the item", "items.back": "Back to items",
  "items.cat": "Category", "items.catAll": "All",
  "items.catFilter": "Filter by category",
  "items.catChip": "{name} ({n})",
  "items.search": "Search by code or name", "items.none": "No items match.",
  "items.onHand": "{n} {unit} on hand", "items.low": "Low",
  "items.code": "Code (unique)", "items.name": "Name",
  "items.nameAr": "Name in Arabic (optional)", "items.unit": "Unit of measure",
  "items.unitLocked": "The unit cannot change once an item has movements.",
  "items.reorder": "Reorder level",
  "items.reorderNote": "At or below this many, the item shows as low. " +
    "0 means no level is set.",
  "items.note": "Note", "items.save": "Save", "items.saved": "Item saved",
  "items.added": "Item added",
  "item.gone": "This item is not on file.",
  "item.onHand": "On hand", "item.avg": "Average cost",
  "item.perUnit": "Per {unit}", "item.value": "Value at cost",
  "item.valueNote": "On hand times average cost",
  "item.noLevel": "Not set", "item.edit": "Edit the item",
  "item.history": "Movements of this item",
  "mv.title": "Stock movements",
  "mv.intro": "Every stock in, out and adjustment, newest first, with the " +
    "journal each one posted to the books.",
  "mv.inNote": "Stock in is booked as goods received: debit Inventory, " +
    "credit Accrued expenses. The supplier bill is matched to it later. " +
    "Opening counts from before the books are in them as one demo " +
    "opening journal.",
  "mv.add": "Record a movement", "mv.back": "Back to movements",
  "mv.filter": "Filter movements", "mv.none": "No movements yet.",
  "mv.when": "{day}, {id}", "mv.journal": "Journal {n}",
  "mv.noJournal": "No journal", "mv.history": "History, before the books",
  "mv.counters": "Takes back {id}", "mv.takenBack": "Taken back by {id}",
  "mv.takeBack": "Take back", "mv.takeBackWhy": "Why (at least 3 characters)",
  "mv.takeBackNote": "Nothing is deleted. A counter-movement is added and " +
    "its own journal reverses the first.",
  "mv.takeBackGo": "Take back the movement", "mv.done": "Movement taken back",
  "tab.locations": "Locations", "tab.transfers": "Transfers",
  "tab.reservations": "Reservations", "tab.counts": "Counts",
  "tab.receipts": "Receipts", "tab.byplace": "By location",
  "tab.variances": "Count variances",
  "mv.k.xout": "Transfer out", "mv.k.xin": "Transfer in",
  "mv.r.purchase": "purchase order", "x.k.xout": "Transfer out",
  "x.k.xin": "Transfer in",
  "mv.k.in": "Stock in", "mv.k.out": "Stock out",
  "mv.k.adjust": "Adjustment", "mv.k.void": "Counter-movement",
  "mv.r.supplier": "supplier", "mv.r.opening": "opening count",
  "mv.r.sale": "sale", "mv.r.used": "used", "mv.r.sample": "sample",
  "mv.r.count-up": "counted over", "mv.r.count-down": "counted short",
  "mv.r.written-off": "written off", "mv.r.damaged": "damaged",
  "mf.all": "All", "mf.in": "In", "mf.out": "Out", "mf.adjust": "Adjust",
  "mf.void": "Taken back",
  "form.title": "Record a stock movement", "form.kind": "Kind of movement",
  "form.k.in": "Stock in", "form.k.out": "Stock out",
  "form.k.adjust": "Adjust",
  "form.about.in": "Goods received. They join the stock at the cost per " +
    "unit you give, and the average cost is worked out again.",
  "form.about.out": "Goods leaving for a sale, for use or as a sample. " +
    "They leave at the current average cost.",
  "form.about.adjust": "A count correction, a write-off or damage. A " +
    "reason is always required.",
  "form.item": "Item", "form.date": "Date",
  "form.onHand": "On hand now: {n} {unit}",
  "form.source": "Source", "form.outWhy": "Reason",
  "form.adjWhy": "Kind of adjustment", "form.qty": "Units",
  "form.cost": "Cost per unit", "form.costOpt": "Cost per unit (optional, " +
    "the average is used when left out)",
  "form.refIn": "Supplier or opening reference",
  "form.refOut": "Reference (invoice, job or recipient)",
  "form.note": "Reason (at least 3 characters)",
  "form.cost.in": "Value received:", "form.cost.out": "Cost taken out:",
  "form.cost.adjust": "Value adjusted:",
  "form.after": "On hand after: {n} {unit}.",
  "form.avgNow": "Average cost now",
  "form.save": "Record the movement", "form.saved": "Movement recorded",
  "low.title": "Low stock",
  "low.intro": "Items at or below their reorder level.",
  "low.rule": "Rule: to reach twice the reorder level, order two times " +
    "the level less what is on hand. An item with no level set is never " +
    "listed.",
  "low.none": "Nothing is low.",
  "low.line": "{n} {unit} on hand, reorder level {level}",
  "low.order": "Order {n} {unit}", "low.stockIn": "Stock in",
  "val.title": "Stock valuation", "val.asAt": "As at {day}",
  "val.item": "Item", "val.unit": "Unit", "val.qty": "Quantity",
  "val.avg": "Average cost", "val.value": "Value",
  "val.total": "Value of stock",
  "val.bridge": "From this report to the books",
  "val.opening": "Of which the opening count, a demo opening journal",
  "val.openingWord": "opening count, a demo opening journal",
  "val.inBooks": "Stock the books should hold",
  "val.balance": "Balance of 1320 Inventory in the books",
  "val.agrees": "The two agree.",
  "val.differs": "The two differ: a movement may be waiting to be placed " +
    "in an open month.",
  "val.note": "Stock is shown at cost. The seeded opening items are " +
    "history from before the ledger's window: their value is in this " +
    "report and in the 1320 balance ({opening}).",
  "x.scope": "Stock at cost, weighted average",
  "x.ruleAvg": "Stock is valued at weighted average cost: the average " +
    "is recalculated on every stock in, and stock out leaves at it.",
  "x.ruleRound": "Fils are rounded half up, and the last unit takes " +
    "every fil that is left.",
  "x.notComputed": "Selling price and margin are not part of this figure: " +
    "stock is shown at cost.",
  "x.k.in": "Stock in", "x.k.out": "Stock out", "x.k.adjust": "Adjustment",
  "x.k.void": "Counter-movement",
  "x.units": "{n} units", "x.onHand": "On hand", "x.fromMoves": "Movements",
  "x.qtyTitle": "Quantity on hand",
  "x.qtySummary": "The units received and adjusted up, less the units " +
    "that left, in the order they were recorded.",
  "x.valueTitle": "Value on hand",
  "x.valueTotal": "Value on hand",
  "x.valueSummary": "Each movement's recorded value, added when stock " +
    "came in and taken off when it left.",
  "x.avgTitle": "Average cost",
  "x.avgSummary": "The value on hand divided by the units on hand.",
  "x.avgStep": "Value on hand divided by units on hand, rounded half up",
  "x.stockTotal": "Value of stock", "x.company": "All items",
  "x.totalSummary": "Every item's value on hand, added up.",
  "why.bad-item": "Choose an item that is on file.",
  "why.bad-qty": "Enter a whole number of units, at least 1.",
  "why.bad-cost": "Enter a cost per unit above zero.",
  "why.need-ref": "Enter a reference.",
  "why.bad-reason": "Choose a reason from the list.",
  "why.need-reason": "Give a reason of at least 3 characters.",
  "why.bad-date": "Enter a real date.",
  "why.future": "A movement cannot be dated after today.",
  "why.closed-month": "That month is closed in the books. Date it in an " +
    "open month.",
  "why.soft-closed-month": "That month is soft-closed in the books. Date " +
    "it in an open month.",
  "why.no-open-month": "There is no open month to date it in.",
  "why.before-latest": "This item already has a movement dated later. " +
    "Date this one on or after it, so costs follow the calendar.",
  "why.negative": "There is not enough on hand: stock cannot go below " +
    "zero.",
  "why.no-cost": "There is no stock to take an average from. Give a cost " +
    "per unit.",
  "why.too-big": "That amount is too large.",
  "why.not-found": "That movement is not on file.",
  "why.is-seed": "Opening counts are history from before the books and " +
    "cannot be taken back.",
  "why.already-voided": "This movement has already been taken back.",
  "why.is-void": "A counter-movement cannot be taken back.",
  "why.void-short": "This cannot be taken back: some of that stock has " +
    "already gone out.",
  "why.void-leftover": "This cannot be taken back: it would leave value " +
    "on hand with no units under it.",
  "why.bad-code": "Enter a code of letters, digits, dots, dashes or " +
    "underscores, up to 20.",
  "why.code-taken": "Another item already has that code.",
  "why.bad-name": "Enter a name.",
  "why.bad-unit": "Choose a unit of measure.",
  "why.bad-level": "Enter the reorder level as a whole number, 0 or more.",
  "why.unit-locked": "The unit cannot change once an item has movements.",
  "why.bad-cat": "Choose one of the four stock groups.",
} as const;

import { EN_LOC } from "./wordsLoc";
import { EN_RES } from "./wordsRes";
import { EN_CNT } from "./wordsCount";
import { EN_REO } from "./wordsReorder";
import { EN_REP } from "./wordsRep";

/** The base words and each slice's own, as one table. */
export const EN = { ...BASE_EN, ...EN_LOC, ...EN_RES, ...EN_CNT,
  ...EN_REO, ...EN_REP } as const;
