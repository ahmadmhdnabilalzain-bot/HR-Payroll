/** The rest of the English words: warnings, corporate tax, the chain,
 * the rules and the PDF (words-en.ts has the VAT page). */
export const EN2: Readonly<Record<string, string>> = {
  "warn.LAYOUT_FROM_2021_GUIDE": "The box layout is read from the " +
    "authority's 2021 returns guide, which may be outdated. Check the " +
    "portal's form before typing the figures in.",
  "warn.NEGATIVE_BOX": "Box {box} is below zero.",
  "warn.REFUND_NOT_APPLICABLE": "A refund is asked for but nothing is " +
    "recoverable.",
  "warn.VOLUNTARY_DISCLOSURE_MAY_BE_NEEDED": "A correction of an earlier " +
    "period is above the threshold: a voluntary disclosure may be needed.",
  "warn.NIL_RETURN": "Nothing happened this period: a nil return is still " +
    "prepared.",
  "nc.title": "Not computed here",
  "nc.arr": "The return's Additional Reporting Requirements section.",
  "nc.portal": "Tax refunds to tourists and imported goods: they come from " +
    "the authority's portal and are entered, not computed.",
  "nc.claims": "Input tax on staff expense claims is not brought into " +
    "this return.",
  "nc.adjust": "Adjustments to Boxes 1, 3, 9 and 10 are not entered in " +
    "this demo (zero).",
  "nc.holidays": "Public holidays are not applied to the due date.",
  "nc.loss": "Tax loss relief and losses carried forward.",
  "nc.qfzp": "Qualifying free zone person rates.",
  "nc.group": "Tax group consolidation.",
  "nc.penalties": "Late filing and late payment penalties.",
  "nc.ctBooks": "Only what this product's ledger holds: the rest of the " +
    "client's own books is not read.",
  "nc.ctLater": "Months after today: the year is open and nothing is " +
    "estimated.",
  "ct.lines": "From accounting profit to tax",
  "ct.profit": "Accounting profit to date",
  "ct.taxable": "Taxable income",
  "ct.loss": "Loss for the period (shown, not carried)",
  "ct.lossShown": "Below zero: taxable income is zero and the loss is " +
    "shown, not carried forward.",
  "ct.zero": "Zero band portion",
  "ct.main": "Main band portion",
  "ct.before": "Tax before relief",
  "ct.sbr": "Small business relief",
  "ct.after": "Corporate tax to date",
  "ct.due": "Return and payment due",
  "ct.zeroStep": "Taxable income up to the zero band's upper limit, at " +
    "the zero band's rate.",
  "ct.mainStep": "Taxable income above the zero band, at the main rate.",
  "ct.beforeStep": "The zero band's tax plus the main band's tax, each " +
    "rounded by the pack's rounding.",
  "ct.dueStep": "Period end ({date}) plus the pack's months.",
  "ct.step.acct": "Posted in the ledger, {from} to {to}",
  "ct.adj.add": "Added back by {name} on {date}",
  "ct.adj.deduct": "Deducted by {name} on {date}",
  "ct.sum.sales": "The company's fee income in the sales register, net " +
    "of VAT and of credit notes.",
  "ct.sum.income": "Income posted in the demo ledger.",
  "ct.sum.expense": "An expense posted in the demo ledger: what the pay " +
    "run, supplier bills and claims posted.",
  "ct.sum.profit": "Income less expenses, to date.",
  "ct.sum.adj": "An adjustment a person entered, with its label.",
  "ct.sum.taxable": "Accounting profit plus what is added back, less what " +
    "is deducted; never below zero.",
  "ct.sum.loss": "A loss is shown, not carried forward here.",
  "ct.sum.zero": "The part of taxable income in the zero band.",
  "ct.sum.main": "The part of taxable income above the zero band.",
  "ct.sum.before": "Tax on the two bands before any relief.",
  "ct.sum.sbr": "Whether small business relief applies, from the " +
    "election and its answers.",
  "ct.sum.after": "Tax after small business relief, to date.",
  "ct.sum.due": "When the return and the payment are due.",
  "ct.st.computed": "Worked out",
  "ct.st.entered": "Entered by a person",
  "ct.st.not-assessed": "Not assessed",
  "ct.st.total": "Total",
  "ct.warn.open": "The tax period is open: these are the figures to " +
    "{date}, not the year's.",
  "ct.warn.payRun": "The October pay run is not signed off yet, so its " +
    "cost is not in the ledger.",
  "adj.title": "Adjustments",
  "adj.lede": "What is added back to, or deducted from, accounting profit " +
    "to reach taxable income. Each is a person's entry with a label.",
  "adj.none": "No adjustment is entered.",
  "adj.label": "What it is",
  "adj.amount": "Amount, AED",
  "adj.effect": "Which way",
  "adj.add": "Add back",
  "adj.deduct": "Deduct",
  "act.adj.add": "Add the adjustment",
  "act.adj.remove": "Remove",
  "adj.note": "Why",
  "adj.source": "Source of the figure",
  "ct.prov.title": "Corporate tax provision",
  "ct.prov.lede": "The tax after relief to date, proposed as one journal. A " +
    "second person signs it off; it posts once, and the ledger's " +
    "period lock and balance check apply.",
  "ct.prov.open": "Ready to propose. Nothing is posted yet.",
  "ct.prov.waiting":
    "Proposed and waiting for a second person to sign it off in " +
    "the ledger.",
  "ct.prov.signed": "Signed off and posted in the ledger.",
  "ct.prov.declined": "Declined in the ledger. It can be proposed again.",
  "ct.prov.nothing": "No tax to provide for to date.",
  "ct.prov.not-available":
    "This company's books have no corporate tax expense account, " +
    "so no provision is proposed here.",
  "ct.prov.propose": "Propose the provision",
  "ct.prov.memo": "Corporate tax provision, {period}",
  "ct.prov.reason": "Corporate tax provided for the tax period to date",
  "ct.prov.dr": "Corporate tax expense",
  "ct.prov.cr": "Accrued expenses (corporate tax)",
  "ct.prov.journal": "Journal",
  "ct.sum.prov": "The provision is the tax after relief, proposed to the " +
    "ledger as one manual journal.",
  "ct.closed": "This ledger month is closed: the register is read only.",
  "ct.reg.title": "Sales register, to date (not posted to the ledger)",
  "ct.reg.step": "Net sales in the register, {from} to {to}",
  "ct.reg.rows": "Rows in the register",
  "ct.reg.rowsN": "{n} rows",
  "ct.reg.diff": "Difference to the ledger's income",
  "ct.reg.diffA": "Sales register, to date",
  "ct.reg.diffB": "Less: income posted to the ledger",
  "ct.reg.diffC": "Difference",
  "ct.sum.reg": "A list of fee-income rows. Its rows are not journals, " +
    "so it is shown for comparison only.",
  "ct.sum.regdiff": "The register and the ledger can differ until the " +
    "register is posted; the difference is not booked anywhere.",
  "from.register": "Sales register",

  "toast.adj": "The adjustment is added.",
  "sbr.title": "Small business relief",
  "sbr.lede": "An election, with two answers it needs. The relief's last " +
    "period is not sourced in the rule pack, so where every condition " +
    "is met it is shown as not assessed.",
  "sbr.q.elected": "Election",
  "sbr.notElected": "Not elected",
  "sbr.elect": "Elect small business relief",
  "sbr.q.priorWithin": "Revenue within the threshold in every earlier " +
    "period?",
  "sbr.q.freeZoneOrMne": "A qualifying free zone person, or a member of a " +
    "multinational group?",
  "sbr.notEntered": "Not entered",
  "sbr.yes": "Yes",
  "sbr.no": "No",
  "sbr.not-elected": "Not elected",
  "sbr.conditions-met": "Conditions met",
  "sbr.condition-not-met": "A condition is not met",
  "sbr.not-assessed": "Not assessed",
  "sbr.why.REVENUE_OVER_THRESHOLD": "Revenue is above the threshold.",
  "sbr.why.PRIOR_PERIOD_REVENUE_OVER_THRESHOLD": "Revenue was above the " +
    "threshold in an earlier period.",
  "sbr.why.QUALIFYING_FREE_ZONE_OR_MNE_MEMBER": "A qualifying free zone " +
    "person or a multinational group member.",
  "sbr.why.PRIOR_PERIODS_NOT_ENTERED": "The earlier periods' answer is " +
    "not entered.",
  "sbr.why.FREE_ZONE_OR_MNE_NOT_ENTERED": "The free zone or group answer " +
    "is not entered.",
  "sbr.why.SBR_END_DATE_UNSOURCED": "The relief's last period is not " +
    "sourced in the rule pack.",
  "sbr.why.PERIOD_AFTER_SBR_LAST_PERIOD": "The period ends after the " +
    "relief's last period.",
  "chain.title": "Sign-off",
  "chain.lede": "A preparer sends it, a second person reviews it, the " +
    "General manager gives the final sign-off. The preparer never " +
    "reviews or signs off their own.",
  "chain.prepare.done": "Prepared",
  "chain.prepare.wait": "Waiting for the preparer",
  "chain.prepare.who": "Preparer",
  "chain.review.done": "Reviewed",
  "chain.review.wait": "Waiting for the reviewer",
  "chain.review.who": "Reviewer",
  "chain.sign.done": "Signed off, prepared for filing",
  "chain.sign.wait": "Waiting for the General manager",
  "chain.sign.who": "General manager",
  "chain.declined": "Declined by {name} on {date}: {reason}",
  "act.prepare": "Send for review",
  "act.review": "Review and send on",
  "act.sign": "Sign off for filing",
  "act.undo": "Take back my step",
  "act.decline": "Decline and send back",
  "act.declineWhy": "Why it goes back (the preparer reads this)",
  "toast.prepare": "Sent for review.",
  "toast.review": "Reviewed and sent to the General manager.",
  "toast.sign": "Signed off. It is prepared for filing.",
  "toast.undo": "Your step is taken back.",
  "toast.declined": "Sent back to the preparer.",
  "why.not-ready": "It cannot be sent while a problem is open.",
  "why.wrong-seat": "Waiting for the {step}; your seat does not take " +
    "this step.",
  "why.same-person": "You took an earlier step, so the {step} must be " +
    "someone else.",
  "why.declined": "It was sent back.",
  "why.locked": "It is locked.",
  "why.not-yours": "Only the person who took the step can take it back.",
  "why.nothing": "There is nothing to take back.",
  "filing.note": "Prepared for filing. Nothing here is sent to the " +
    "authority; a named person types the figures into its portal.",
  "rule.line": "{what}: {value}",
  "rule.unset": "{what}: no value (not sourced)",
  "rule.hyp": "hypothetical, not law",
  "rule.box201Layout": "Box layout of the return",
  "rule.errorCorrectionThresholdFils": "Threshold for correcting an " +
    "earlier period",
  "rule.returnDueDaysAfterPeriodEnd": "Days after the period end",
  "rule.returnDueRollsToNextBusinessDay": "Moves to the next business day",
  "rule.weekendDays": "Weekend days",
  "rule.standardRateBps": "Standard rate",
  "rule.vatRounding": "VAT rounding",
  "rule.zeroBandUpperFils": "Zero band upper limit",
  "rule.zeroBandRateBps": "Zero band rate",
  "rule.mainRateBps": "Main rate",
  "rule.taxRounding": "Tax rounding",
  "rule.sbrRevenueThresholdFils": "Small business relief revenue " +
    "threshold",
  "rule.sbrLastPeriodEnd": "Small business relief last period end",
  "rule.returnDueMonthsAfterPeriodEnd": "Months after the period end",
  "status.official": "Official",
  "status.secondary": "Secondary source",
  "status.convention": "Our convention",
  "status.unsourced": "Not sourced",
  "pdf.button": "Download the prepared return (PDF)",
  "pdf.vat.title": "VAT return, prepared for filing",
  "pdf.ct.title": "Corporate tax workings, prepared for filing",
  "pdf.notYet": "Not yet",
  "pdf.rules": "Rules, sources and status",
  "pdf.rule": "Rule",
  "pdf.status": "Status",
  "pdf.source": "Source",
  "pdf.filing": "How it is filed",
  "pdf.note": "{name} types these figures into the authority's portal " +
    "by hand. This document is the workings, prepared for filing.",
  "pdf.noName": "The preparer (not named until the return is prepared)",
  "sale.fees-az": "Account and service fees, Abu Dhabi",
  "sale.fees-du": "Account and service fees, Dubai",
  "sale.export": "Services to clients abroad",
  "sale.margin": "Margin income",
  "sale.credit": "Credit note, fee billed twice",
};
