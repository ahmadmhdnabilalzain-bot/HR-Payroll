/**
 * Every English word on the Sales screens (the Arabic is in
 * words-ar.ts, key for key). Decisions are "sign off", "issue" and
 * "send back", never "approved". No sentence says a document is sent
 * to, or accepted by, anyone outside the company: a printed invoice is
 * a layout for the company's records.
 */
export const EN1 = {
  cancel: "Cancel", "who.team": "Finance team",
  "tab.label": "Sales invoicing", "tab.home": "Overview",
  "tab.customers": "Customers", "tab.quotes": "Quotes",
  "tab.invoices": "Invoices", "tab.receipts": "Receipts",
  "tab.aging": "Aged receivables",
  "na.title": "Not available",
  "na.body": "Sales invoicing is for HR and the General manager, and for " +
    "the finance seats. Your seat does not open it.",
  "act.edit": "Edit the draft", "act.takeBack": "Take back",
  "form.back": "Back to the list", "form.save": "Save",
  "form.saveDraft": "Save the draft",
  "lock.closed-month": "That month is closed in the books. Pick a date " +
    "in an open month.",
  "lock.soft-closed-month": "That month is soft-closed in the books. " +
    "Pick a date in an open month, or ask for the month to be reopened.",
  "lock.no-open-month": "There is no open month in the books for that " +
    "date.",
  "lock.bad-date": "Enter a date.",
  "ov.title": "Sales invoicing",
  "ov.intro": "Quote a customer, issue the invoice once a second person " +
    "signs it off, record what comes in, and check it on your account " +
    "statement.",
  "ov.customers": "Customers", "ov.customersNote": "With terms and a TRN",
  "ov.quotes": "Quotes sent", "ov.quotesNote": "Waiting for the customer",
  "ov.invoices": "Waiting for your sign-off",
  "ov.invoicesNote": "Sales invoices someone else prepared",
  "ov.open": "Invoices with money owed",
  "ov.openNote": "See the aged receivables",
  "ov.notOn": "Receipts not yet on the statement",
  "ov.notOnNote": "Match them on the statement check",
  "ov.steps": "How a sale travels",
  "ov.s1": "Add the customer with their payment terms.",
  "ov.s2": "Write a quote, mark it sent, record the customer's answer, " +
    "and turn an accepted quote into a draft invoice.",
  "ov.s3": "Send the invoice for sign-off. A different person signs it " +
    "off: it is issued, given its number and booked.",
  "ov.s4": "Record each receipt against the invoices it pays.",
  "ov.s5": "Enter the credit line from your account statement; the check " +
    "confirms the receipt by its amount and reference.",
  "ov.honest": "This records and checks. It sends nothing to anyone; the " +
    "ledger reads the issued invoices, credit notes and receipts.",
  "cus.title": "Customers",
  "cus.intro": "Who the company sells to, their payment terms, and what " +
    "each one owes.",
  "cus.add": "Add a customer", "cus.addTitle": "Add a customer",
  "cus.editTitle": "Edit the customer", "cus.edit": "Edit details",
  "cus.name": "Name", "cus.nameAr": "Name in Arabic",
  "cus.trn": "TRN", "cus.termsLabel": "Payment terms (days)",
  "cus.contact": "Contact",
  "cus.trnNote": "TRN: 15 digits, or leave it empty. Two customers " +
    "cannot share one.",
  "cus.terms": "{n} days", "cus.noTrn": "No TRN given",
  "cus.trnShown": "TRN {trn}", "cus.openCount": "{n} open invoice(s)",
  "cus.errName": "Enter the customer's name.",
  "cus.errTrn": "A TRN is 15 digits.",
  "cus.errTrnTaken": "Another customer already has this TRN.",
  "cus.errTerms": "Payment terms are whole days from 0 to 365.",
  "cus.added": "Customer added.", "cus.saved": "Customer saved.",
  "cus.gone": "There is no such customer.",
  "cus.statement": "Customer statement", "cus.open": "Open invoices",
  "cus.noneOpen": "Nothing is owed.", "cus.history": "History",
  "cus.hQuote": "Quote {no}", "cus.hInvoice": "Invoice {no}",
  "cus.hReceipt": "Receipt {no}",
  "doc.customer": "Customer", "doc.pick": "Choose a customer",
  "doc.date": "Date", "doc.by": "Prepared by",
  "doc.lineN": "Line {n}", "doc.description": "Description",
  "doc.qty": "Quantity", "doc.unitPrice": "Unit price",
  "doc.taxCode": "Tax code", "doc.net": "Net", "doc.vat": "VAT",
  "doc.total": "Total", "doc.addLine": "Add a line",
  "doc.removeLine": "Remove this line",
  "doc.errCustomer": "Choose a customer.", "doc.errDate": "Enter a date.",
  "doc.errLines": "Add at least one line (fifty at most).",
  "doc.errVat": "The VAT for this date cannot be worked out, so the " +
    "document cannot be saved, sent or signed off. Nothing was posted.",
  "doc.errLine": "Each line needs a description, a whole quantity and a " +
    "unit price above nothing.",
  "doc.rateSource": "VAT worked out by the engine at {rate}, the rule " +
    "pack's standard rate on the date ({pack}). Source: {note}.",
  "doc.noRate": "Enter a date to see the VAT.",
  "doc.sourceLink": "Open the source",
  "tax.SR": "SR, standard rate", "tax.ZR": "ZR, zero-rated",
  "tax.EX": "EX, exempt", "tax.OOS": "OOS, out of scope",
  "qt.title": "Quotes",
  "qt.intro": "A quote is a draft until you mark it sent; then record the " +
    "customer's answer. An accepted quote becomes a draft invoice once.",
  "qt.add": "Write a quote", "qt.addTitle": "Write a quote",
  "qt.editTitle": "Edit the quote", "qt.heading": "Quote {no}",
  "qt.gone": "There is no such quote.",
  "qt.cannotEdit": "Only the person who wrote a draft quote can edit it.",
  "qt.saved": "Quote saved as a draft.", "qt.markSent": "Mark as sent",
  "qt.sent": "Quote marked as sent.",
  "qt.noteLabel": "The customer's answer, in a few words",
  "qt.accept": "Record: accepted", "qt.decline": "Record: declined",
  "qt.errNote": "Say in a few words how the customer answered.",
  "qt.accepted": "Recorded as accepted.",
  "qt.declined": "Recorded as declined.",
  "qt.answer": "Answer", "qt.recordedBy": "recorded by {who}, {day}",
  "qt.invoice": "Invoice", "qt.convert": "Turn into a draft invoice",
  "qt.converted": "A draft invoice was made from the quote.",
  "qt.seeded": "This quote is from before the demo began; it is settled.",
  "qs.draft": "Draft", "qs.sent": "Sent", "qs.accepted": "Accepted",
  "qs.declined": "Declined",
};
