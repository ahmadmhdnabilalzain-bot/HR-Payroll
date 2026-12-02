/** The second half of the English words (invoices, receipts, the
 * statement check, reports, the explain drawer and the PDF). */
export const EN2 = {
  "inv.title": "Sales invoices",
  "inv.intro": "An invoice is a draft with no number until a second " +
    "person signs it off: then it is issued, numbered in its series and " +
    "booked. A voided invoice keeps its number; a credit note reverses it.",
  "inv.add": "Write an invoice", "inv.addTitle": "Write an invoice",
  "inv.editTitle": "Edit the draft invoice", "inv.heading": "Invoice {no}",
  "inv.noNumber": "Draft (no number yet)", "inv.filter": "Show",
  "inv.none": "No invoice is in this state.",
  "inv.gone": "There is no such invoice.",
  "inv.cannotEdit": "Only the person who wrote a draft invoice can edit it.",
  "inv.saved": "Invoice saved as a draft. It has no number yet.",
  "inv.dates": "Dated {day}, due {due}", "inv.due": "Due",
  "inv.dueOn": "due {day}", "inv.dueTerms": "{day} ({n} days' terms)",
  "inv.signedBy": "Signed off and issued by", "inv.fromQuote": "From quote",
  "inv.dupReason": "Why it is not a duplicate",
  "inv.voidReason": "Voided",
  "inv.credited": "{cn} on {day}: {why}",
  "inv.received": "Received so far", "inv.owed": "Still owed",
  "inv.notBooked": "Not booked: nothing reaches the ledger until the " +
    "invoice is issued.",
  "inv.booked": "Booked once: the ledger posts this invoice to trade " +
    "receivables, sales and output VAT.",
  "inv.bookedCredited": "Booked, then reversed by its credit note, each " +
    "as its own journal.",
  "inv.opening": "Opening history from before the ledger's window: it is " +
    "listed here and in the aged receivables, and is in the books as a " +
    "demo opening journal.",
  "inv.reasonLabel": "Reason",
  "inv.send": "Send for sign-off", "inv.discard": "Set the draft aside",
  "inv.sent": "Sent for sign-off.",
  "inv.dupWarn": "This may repeat {list}: the same customer, total and " +
    "date. Give a reason to send it anyway.",
  "inv.errDup": "It looks like a duplicate: give a reason to go on.",
  "inv.returnedWhy": "Sent back: {why}",
  "inv.notYours": "This draft is someone else's; they send it.",
  "inv.secondPerson": "A different person signs off what you prepared " +
    "or sent.",
  "inv.signOff": "Sign off and issue", "inv.sendBack": "Send back to draft",
  "inv.errReason": "Give a reason of a few words.",
  "inv.issued": "Issued: it has its number and is booked.",
  "inv.returned": "Sent back to draft with your reason.",
  "inv.takenBack": "Taken back to draft.",
  "inv.voidTitle": "Void with a credit note",
  "inv.voidNote": "Raising a credit note keeps the invoice's number. A " +
    "second person signs it off; only then is the invoice credited and " +
    "its journal reversed.",
  "inv.cnRaised": "Credit note raised. A second person signs it off before " +
    "the invoice is credited.",
  "inv.cnWaiting": "Credit note waiting for sign-off. The invoice stays as " +
    "it is until a second person signs it off.",
  "inv.cnRaisedBy": "Raised by {who} on {day}: {why}",
  "inv.cnSecond": "A different person signs this credit note off.",
  "inv.cnSignOff": "Sign off the credit note",
  "inv.cnDecline": "Decline the credit note",
  "inv.cnTakeBack": "Take back the credit note request",
  "inv.cnDeclined": "Declined by {who} on {day}: {why} The invoice is " +
    "unchanged; a new credit note can be raised.",
  "inv.cnSignedOff": "Credit note signed off and posted. The invoice is " +
    "credited.",
  "inv.cnDeclinedToast": "Credit note declined. The invoice is unchanged.",
  "inv.cnUndone": "The credit note request was taken back.",
  "inv.voidPaidNote": "Money is recorded against this invoice, so it " +
    "cannot be voided. Take the receipt back first if it was wrong.",
  "inv.voidDate": "Credit note date", "inv.void": "Void and credit",
  "inv.errVoidPaid": "A receipt is recorded against this invoice; it " +
    "cannot be voided.",
  "inv.errVoidDate": "A credit note cannot be dated before its invoice.",
  "inv.voided": "Voided.", "inv.undoVoid": "Take back the void",
  "inv.voidUndone": "The void was taken back.",
  "if.all": "All", "if.draft": "Draft", "if.waiting": "Waiting",
  "if.issued": "Issued", "if.part-paid": "Part-paid", "if.paid": "Paid",
  "if.void": "Void", "if.cn-waiting": "Credit note waiting",
  "is.draft": "Draft", "is.waiting": "Waiting for sign-off",
  "is.issued": "Issued", "is.part-paid": "Part-paid", "is.paid": "Paid",
  "is.void": "Void", "is.cn-waiting": "Credit note waiting for sign-off",
  "rc.title": "Customer receipts",
  "rc.intro": "Money received, each against the invoices it pays. A " +
    "receipt can never take more than an invoice still owes.",
  "rc.add": "Record a receipt", "rc.addTitle": "Record a receipt",
  "rc.heading": "Receipt {no}", "rc.gone": "There is no such receipt.",
  "rc.line": "{day}, {how}, reference {ref}",
  "rc.onStmt": "On the statement", "rc.notOnStmt": "Not yet on the statement",
  "rc.stillOwed": "Still owed:", "rc.amountFor": "Received for {no}",
  "rc.date": "Date received", "rc.method": "How it was paid",
  "rc.reference": "The payer's reference",
  "rc.refNote": "Type the reference the account statement will carry: " +
    "the check matches on it and the amount together.",
  "rc.record": "Record the receipt", "rc.total": "Total received",
  "rc.added": "Receipt recorded.",
  "rc.errNone": "Enter what was received against at least one invoice.",
  "rc.errNotOpen": "That invoice has nothing owed on it.",
  "rc.errOver": "That is more than the invoice still owes. An " +
    "over-payment is not recorded here: enter no more than is owed.",
  "rc.errAmount": "Enter amounts in figures with a point.",
  "rc.errRef": "Enter the payer's reference (three characters or more).",
  "rc.takeBack": "Reverse this receipt",
  "rc.undone": "The receipt was reversed.",
  "rc.reversed": "Reversed",
  "rc.reversedNote": "Reversed on {day} by {who}. Its reversing journal " +
    "is in the books, and the invoices it paid are owed again.",
  "m.transfer": "Transfer", "m.cheque": "Cheque", "m.card": "Card",
  "m.cash": "Cash",
  "sc.title": "Receipts statement check",
  "sc.intro": "A statement line confirms a receipt when it carries the " +
    "receipt's amount AND its reference. A line is used once. Nothing is " +
    "matched by an amount alone.",
  "sc.matched": "Confirmed by the statement",
  "sc.noneMatched": "No receipt is confirmed yet.",
  "sc.matchedBy": "Amount and reference {ref}, on the statement {day}",
  "sc.notOn": "Not yet on the statement",
  "sc.noneMissing": "Every receipt is on the statement.",
  "sc.fill": "Fill the form from this receipt",
  "sc.fillText": "Incoming transfer {ref}",
  "sc.filled": "The form now holds {no}'s own amount and reference. Check " +
    "them against your statement before you add the line.",
  "sc.unexplained": "Statement lines no receipt explains",
  "sc.noneUnexplained": "Every credit line is explained.",
  "sc.addTitle": "Add a line from the account statement",
  "sc.addNote": "Type the credit line as the statement shows it.",
  "sc.date": "Date", "sc.text": "Text on the statement",
  "sc.amount": "Amount", "sc.add": "Add the line",
  "sc.added": "Statement line added.",
  "sc.err": "Enter the text and the amount in figures with a point.",
  "st.title": "Statement: {name}", "st.asOf": "As at {day}",
  "st.date": "Date", "st.doc": "Document", "st.charged": "Charged",
  "st.received": "Received or credited", "st.balance": "Balance",
  "st.total": "Totals", "st.k.invoice": "Invoice",
  "st.k.credit": "Credit note", "st.k.receipt": "Receipt",
  "st.k.reversal": "Reversal",
  "st.none": "Nothing has been charged to this customer yet.",
  "st.note": "Invoices, credit notes and receipts dated up to this day.",
  "ag.title": "Aged receivables", "ag.figure": "Owed by customers",
  "ag.customer": "Customer", "ag.current": "Current",
  "ag.d30": "1 to 30 days", "ag.d60": "31 to 60 days",
  "ag.d90": "61 to 90 days", "ag.over90": "Over 90 days",
  "ag.total": "Total", "ag.all": "All customers",
  "ag.none": "No customer owes anything.",
  "ag.note": "Days past each invoice's due date. Open invoices from " +
    "before the ledger's window are listed as opening history.",
  "ex.vatTitle": "VAT on this document",
  "ex.vatSummary": "The engine works the VAT out at the rule pack's " +
    "standard rate on the document's date: rounded once for the document " +
    "and shared to the lines by largest remainder, so the lines add up.",
  "ex.vatLine": "Line {n} ({code})", "ex.vatTotal": "VAT",
  "ex.rate": "Standard rate", "ex.fromLines": "The document's lines",
  "ex.fromPack": "The VAT rule pack",
  "ex.rateRule": "Standard rate {rate} on the date, from rule pack {pack}.",
  "ex.notSent": "Nothing is sent to any authority from here.",
  "ex.scope": "UAE VAT rule pack", "ex.scopeBooks": "The company's books",
  "ex.totalTitle": "Total of this document",
  "ex.totalSummary": "The total is the net of the lines plus their VAT, " +
    "nothing else.",
  "ex.agedTitle": "Aged receivables", "ex.asOf": "As at",
  "ex.agedSummary": "What is still owed on each issued invoice as at " +
    "{day}, placed by days past its due date.",
  "ex.agedLine": "{no}, due {due}, {days} days past",
  "ex.agedNone": "No invoice in this column",
  "ex.agedRule": "Due date = invoice date + the customer's terms; " +
    "columns by days past due.",
  "ex.ownRule": "The company's own reporting convention",
  "ex.agedNot": "Receipts and invoices dated after this day are not counted.",
  "ex.fromClock": "The demo's date",
  "ex.balTitle": "Customer balance",
  "ex.balSummary": "Charged less received or credited, up to {day}.",
  "pdf.button": "Download the invoice PDF",
  "pdf.title": "Tax invoice layout {no}",
  "pdf.subtitle": "A tax invoice layout for your records",
  "pdf.customer": "Customer", "pdf.customerTrn": "Customer TRN",
  "pdf.rate": "VAT at {rate}, the standard rate of the rule pack on the " +
    "date. Source: {note}.",
  "pdf.void": "Void: {reason} Credit note {cn}.",
  "pdf.records": "Printed from the company's books for its records.",
};
