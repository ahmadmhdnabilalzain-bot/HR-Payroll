/** English words for Contracts. Decisions are "sign off", "decline" and
 * "end", never "approved". Sign-off is an internal record, not an
 * electronic signature. No sentence says a clause is legally checked. */
export const EN = {
  // Tabs and shared
  "tab.label": "Contracts pages", "tab.home": "Overview",
  "tab.register": "Register", "tab.obligations": "Obligations",
  "tab.library": "Templates and clauses", "tab.setup": "Setup",
  "na.title": "Contracts",
  "na.body": "Contracts are shown to the HR manager and the General " +
    "manager. A line manager reads the contracts they own.",
  "who.unknown": "A colleague", "rules.open": "Rules used",
  "sign.note": "This is an internal sign-off record, not an electronic " +
    "signature. It shows who agreed each step and when; it does not " +
    "sign the contract itself.",
  // Statuses, kinds, months
  "st.draft": "Draft", "st.in-review": "In review",
  "st.signed-off": "Signed off", "st.active": "Active",
  "st.expiring": "Expiring", "st.expired": "Expired",
  "st.renewed": "Renewed", "st.ended": "Ended",
  "st.declined": "Declined",
  "kind.customer": "Customer", "kind.supplier": "Supplier",
  "kind.employee": "Employee-related", "kind.lease": "Lease",
  "kind.service": "Service",
  "mon.01": "January", "mon.02": "February", "mon.03": "March",
  "mon.04": "April", "mon.05": "May", "mon.06": "June",
  "mon.07": "July", "mon.08": "August", "mon.09": "September",
  "mon.10": "October", "mon.11": "November", "mon.12": "December",
  // Overview
  "ov.title": "Contracts overview",
  "ov.intro": "What ends soon, what has run out, what waits for sign-off " +
    "and what is overdue. Each figure opens the list it counts, and its " +
    "working shows how it was counted.",
  "ov.pageSummary": "The six figures on this page, each counted from " +
    "the register as it stands today.",
  "ov.d30": "Ending in 30 days", "ov.d60": "Ending in 60 days",
  "ov.d90": "Ending in 90 days", "ov.expired": "Expired",
  "ov.awaiting": "Awaiting sign-off", "ov.overdue": "Overdue obligations",
  "ov.d30Note": "Live contracts whose end falls in the next 30 days.",
  "ov.d60Note": "Live contracts whose end falls in the next 60 days " +
    "(this includes the 30).",
  "ov.d90Note": "Live contracts whose end falls in the next 90 days " +
    "(this includes the 60).",
  "ov.expiredNote": "Signed-off contracts whose end date has passed " +
    "and that were not renewed or ended.",
  "ov.awaitingNote": "Contracts sent for review and not yet fully " +
    "signed off.",
  "ov.overdueNote": "Obligations not done and past their due day.",
  "ov.calendar": "Renewal calendar",
  "ov.calendarNote": "Contracts that are live or signed off, by the " +
    "month they end.",
  "ov.calendarNone": "No live contract ends in the coming months.",
  "ov.endsOn": "Ends {day}. Owner: {who}.",
  "ov.steps": "How a contract moves",
  "ov.s1": "Add the contract from a template, or from scratch.",
  "ov.s2": "Send it for review: reviewers sign off in order, then the " +
    "named signatory gives the final sign-off.",
  "ov.s3": "Track obligations and watch the reminders before the end " +
    "and before the notice date.",
  "ov.s4": "Renew it as a new version, or end it with a reason.",
  "ov.honest": "A contract posts nothing to the books: a value on the " +
    "record is a figure to read, not a booking.",
  // Register
  "reg.title": "Contract register",
  "reg.intro": "Every contract you may read. Narrow it by kind, status, " +
    "owner or a word in its title or counterparty.",
  "reg.summary": "The contracts listed below, after the choices made " +
    "on this page.",
  "reg.presets": "Lists", "reg.new": "New contract", "reg.back": "Register",
  "reg.kind": "Kind", "reg.status": "Status", "reg.owner": "Owner",
  "reg.search": "Search", "reg.any": "Any",
  "reg.count": "{n} contracts shown.",
  "reg.none": "No contract matches these choices.",
  "reg.line": "{kind}. Ends {end}. Owner: {who}.",
  "pre.all": "All", "pre.expiring-30": "Ending in 30 days",
  "pre.expiring-60": "Ending in 60 days",
  "pre.expiring-90": "Ending in 90 days", "pre.expired": "Expired",
  "pre.awaiting": "Awaiting sign-off",
  // Contract page
  "con.gone": "Contract not found",
  "con.goneBody": "There is no contract here that you may read.",
  "con.sections": "Contract sections", "con.edit": "Edit details",
  "sec.details": "Details", "sec.steps": "Sign-off steps",
  "sec.obligations": "Obligations", "sec.documents": "Documents",
  "sec.links": "Links", "sec.history": "History",
  "con.explain": "How this contract's status was worked out",
  "con.explainSummary": "The status comes from the stored sign-off " +
    "and the dates, as at today.",
  "con.explainStatus": "Status today: {st}",
  "con.explainEnd": "End date: {day}",
  "con.explainNotice": "Last day to give notice: {day}",
  "con.term": "Term", "con.termMonths": "{n} months",
  "con.yes": "Yes", "con.no": "No", "con.none": "None",
  "con.noticeDays": "{n} days", "con.noticeDate": "Notice date",
  "con.version": "Version", "con.renewedFrom": "Renewed from",
  "con.renewedTo": "Renewed as", "con.reason": "Reason",
  "con.clauses": "Clauses", "con.reminders": "Reminders",
  "con.noReminders": "No reminder is scheduled for this contract.",
  "con.remindEnd": "Reminder on {on}, before the end on {due}.",
  "con.remindNotice": "Reminder on {on}, before the notice date " +
    "{due}.",
  // Form
  "form.addTitle": "New contract", "form.editTitle": "Edit contract",
  "form.summary": "What the form checks before it saves a contract.",
  "form.item1": "Titles, parties and owner are filled in.",
  "form.item2": "The end is not before the start, and the notice " +
    "period is a number of days.",
  "form.item3": "An employee-related contract carries no value.",
  "form.titleEn": "Title in English", "form.titleAr": "Title in Arabic",
  "form.kind": "Kind", "form.template": "Template",
  "form.noTemplate": "No template",
  "form.own": "Our side",
  "form.counterparty": "Other party",
  "form.owner": "Owner", "form.start": "Starts", "form.end": "Ends",
  "form.auto": "Renews automatically",
  "form.renewalOn": "Renewal takes effect on",
  "form.notice": "Notice period in days",
  "form.derived": "Term: {months} months. Last day to give notice: " +
    "{notice}. If it renews, from {renewal}.",
  "form.value": "Value in AED (optional)",
  "form.valueNote": "A figure to read. It is not a price list and " +
    "nothing is booked.",
  "form.noPay": "An employee-related contract holds no pay or value.",
  "form.note": "Note", "form.clauses": "Clauses to include",
  "form.save": "Save contract", "form.cancel": "Cancel",
  "form.added": "Contract added as a draft.",
  "form.saved": "Contract saved.",
  "form.locked": "This contract cannot be edited",
  "form.lockedBody": "Details can be edited while a contract is a " +
    "draft or declined. After it is signed off, renew or end it " +
    "instead.",
  // Sign-off steps
  "step.intro": "Reviewers sign off in order, then the named signatory " +
    "gives the final sign-off. Anyone on a step may decline it, with a " +
    "reason.",
  "step.none": "This contract has not been sent for review.",
  "step.roleReview": "Review {n}", "step.roleFinal": "Final sign-off",
  "step.waitingNow": "Waiting for this person now.",
  "step.waitingLater": "Waiting for the steps before it.",
  "step.signedOn": "Signed off on {day}.",
  "step.declinedOn": "Declined on {day}.",
  "step.sendTitle": "Send for review",
  "step.sendBody": "Name who reviews and who gives the final sign-off. " +
    "In this demo the people who can act are the HR manager and the " +
    "General manager.",
  "step.useReviewer": "Add a reviewer before the final sign-off",
  "step.reviewer": "Reviewer", "step.signatory": "Final signatory",
  "step.send": "Send for review",
  "step.sentDone": "Sent for review.",
  "step.yourTurn": "Your step",
  "step.note": "Note (optional)", "step.signOff": "Sign off",
  "step.signedDone": "Signed off.",
  "step.declineReason": "Reason for declining",
  "step.decline": "Decline", "step.declinedDone": "Declined.",
  "step.declineTitle": "Decline this step, with a reason",
  "step.reopen": "Reopen as a draft",
  "step.separate": "The person who sent this contract for review " +
    "cannot sign it off (a setting in Contract reminders).",
  "step.notYours": "Waiting for {who}.",
  // Renew and end
  "ren.title": "Renew",
  "ren.body": "Renewing makes a new version with a new term, linked to " +
    "this one. This version stays on record as renewed.",
  "ren.start": "New term starts", "ren.months": "Term in months",
  "ren.ends": "The new term ends on {day}.", "ren.go": "Renew contract",
  "ren.done": "Renewed as a new version.",
  "end.title": "End this contract",
  "end.body": "Ending keeps the record and stops its reminders.",
  "end.reason": "Reason for ending", "end.go": "End contract",
  "end.done": "Contract ended.",
  // Obligations
  "ob.intro": "Duties and milestones that come with this contract, each " +
    "with an owner and a due day.",
  "ob.none": "No obligation on this contract yet.",
  "ob.addTitle": "Add an obligation", "ob.what": "What is to be done",
  "ob.owner": "Owner", "ob.due": "Due on", "ob.add": "Add obligation",
  "ob.added": "Obligation added.",
  "ob.line": "Owner: {who}. Due {day}.",
  "ob.open": "Open", "ob.done": "Done", "ob.overdue": "Overdue",
  "ob.markDone": "Mark done", "ob.reopen": "Reopen",
  "obs.title": "Contract obligations",
  "obs.intro": "Every obligation and milestone on the contracts you " +
    "may read. Overdue is worked out from today's date.",
  "obs.summary": "The obligations listed below.",
  "obs.filters": "Obligation lists",
  "obs.count": "{n} obligations shown.",
  "obs.none": "No obligation in this list.",
  "obf.all": "All", "obf.open": "Open", "obf.overdue": "Overdue",
  "obf.done": "Done",
  // Documents and links
  "doc.intro": "Documents kept with this contract, found in the " +
    "Documents module.",
  "doc.introFree": "Write down the name of each file kept with this " +
    "contract. No file is uploaded here.",
  "doc.none": "No document kept with this contract.",
  "doc.line": "Added by {who} on {day}.",
  "doc.remove": "Remove", "doc.add": "Add document",
  "doc.added": "Document added.", "doc.search": "Find a document",
  "doc.free": "File name",
  "lnk.intro": "Link the contract to the deal, order or supplier it " +
    "belongs to. A link is a reference only.",
  "lnk.deal": "CRM deals", "lnk.purchase": "Purchase orders",
  "lnk.supplier": "Suppliers",
  "lnk.search.deal": "Find a deal", "lnk.search.purchase": "Find an order",
  "lnk.search.supplier": "Find a supplier",
  "lnk.free.deal": "Deal name or reference",
  "lnk.free.purchase": "Order number",
  "lnk.free.supplier": "Supplier name",
  "lnk.none": "Nothing linked.", "lnk.add": "Add link",
  "lnk.added": "Link added.", "lnk.remove": "Remove",
  "lnk.picked": "Picked from the record.",
  "lnk.written": "Written as a reference.",
  "pick.none": "No match.",
  // History
  "hist.line": "{who}, {day}",
  "hist.created": "Contract added", "hist.edited": "Details changed",
  "hist.sent": "Sent for review", "hist.signed-off": "Step signed off",
  "hist.declined": "Declined", "hist.reopened": "Reopened as a draft",
  "hist.renewed": "Renewed as a new version",
  "hist.renewed-from": "Made by renewing an earlier version",
  "hist.ended": "Ended", "hist.ob-added": "Obligation added",
  "hist.ob-done": "Obligation done",
  "hist.ob-reopened": "Obligation reopened",
  "hist.doc-added": "Document added",
  "hist.doc-removed": "Document removed",
  "hist.link-added": "Link added", "hist.link-removed": "Link removed",
  // Library
  "lib.title": "Templates and clauses",
  "lib.note": "Clause wording is a drafting starting point for the " +
    "company's own lawyer. It is general, neutral text; it is not legal " +
    "advice and has not been checked for any particular deal.",
  "lib.summary": "The templates and clauses held in this library.",
  "lib.templates": "Templates", "lib.clauses": "Clauses",
  "lib.start": "Start a contract",
  "lib.uses": "{kind}. {n} clauses. Starts with {notice} days notice " +
    "and {months} months.",
  "lib.usedIn": "Used in {n} templates.",
  // Setup
  "set.title": "Contract reminders",
  "set.intro": "How early a contract reminds its owner, and who owns a " +
    "new contract unless someone else is chosen.",
  "set.summary": "The lead times and rules this company has chosen.",
  "set.expiry": "Remind this many days before the end",
  "set.expiryNote": "Also the point where a live contract shows as " +
    "expiring.",
  "set.notice": "Remind this many days before the notice date",
  "set.noticeNote": "The notice date is the end less the notice period.",
  "set.role": "Owner of a new contract",
  "set.roleHr": "HR manager", "set.roleGm": "General manager",
  "set.separate": "The person who sends a contract for review cannot " +
    "sign it off",
  "set.reminders": "Reminders reach the owner's To do and bell for " +
    "contracts made in this company's own record. The sample register " +
    "shows its dates on its pages only.",
  "set.save": "Save settings", "set.saved": "Saved.",
  // Why a step was refused
  "why.title": "Give a title (up to 120 letters).",
  "why.party": "Name both parties.", "why.owner": "Choose an owner.",
  "why.kind": "Choose a kind.", "why.start": "Check the start date.",
  "why.end": "Check the end date.",
  "why.order": "The end cannot be before the start.",
  "why.notice": "The notice period is a number of days, 0 to 365.",
  "why.months": "The term must be between 1 and 600 months.",
  "why.value": "A value is an amount in AED, for example 1250.50.",
  "why.employeeValue": "An employee-related contract holds no value.",
  "why.template": "Choose a template from the list.",
  "why.clauses": "Choose clauses from the library.",
  "why.renewal": "The renewal day must be a real day after the start.",
  "why.note": "The note is too long.",
  "why.lead": "Lead times are whole days: 1 to 365 before the end, 0 " +
    "to 365 before the notice date.",
  // Explain
  "x.subject": "Contracts", "x.total": "Total", "x.from": "Contract register",
  "x.items": "{n} counted", "x.today": "Today (demo date)",
  "x.lead": "Reminder lead time", "x.days": "{n} days",
  "x.not": "A value on a contract is shown for reading; it is not added " +
    "to any total and nothing is booked.",
  "x.scope": "UAE; one company's own register.",
  "x.r.status": "A signed-off contract is active from its start, " +
    "expiring inside the reminder lead time before its end, and " +
    "expired after its end. Draft, in review, declined, renewed and " +
    "ended are kept as set.",
  "x.r.end": "A live contract counts when its end falls from today up " +
    "to the number of days named.",
  "x.r.expired": "A signed-off contract whose end is before today and " +
    "which was not renewed or ended.",
  "x.r.awaiting": "A contract sent for review whose steps are not all " +
    "signed off.",
  "x.r.overdue": "An obligation not done whose due day is before today.",
  "x.r.see": "HR and the General manager see every contract. A line " +
    "manager sees only contracts they own, never an employee-related " +
    "one.",
  "x.r.term": "Term, notice date and renewal day are worked out from " +
    "the start, the end and the notice period.",
  "x.r.lead": "A reminder is due from its lead time before the end or " +
    "the notice date, until that day.",
  "x.r.lib": "Clauses are general, neutral wording for the company's " +
    "lawyer to settle.",
  "x.r.nopost": "Contracts post nothing to the books.",
} as const;
