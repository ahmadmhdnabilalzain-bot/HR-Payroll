/** Warnings from attendance: rules, cases, letters, the file (24ce). */
export const warnings = {
  title: "Warnings",
  lede: "Rules read attendance and suggest a warning letter. HR decides " +
    "every one: sign off, book or decline. Nothing is sent or applied " +
    "by itself.",
  settings: "Rules and wording",
  myTitle: "My warnings",
  personTitle: "Warnings: {name}",
  personLede: "Letters held in the file, and the notices booked. A " +
    "declined suggestion is never shown to the person.",
  personNone: "No warnings on this file.",
  outside: "This page is not open to your role.",
  notFound: "This case is not here, or you may not open it.",
  caseTitle: "Warning case",
  caseHead: "{name}: {ref}",
  suggestTitle: "Suggested warning",
  suggestHead: "Suggested warning: {name}",
  suggestLede: "The attendance rule found enough events. Read them, then " +
    "book a case, or decline with a reason.",
  suggestGone: "Nothing to decide here: the suggestion was decided, or " +
    "the events no longer reach the threshold.",
  suggestedTitle: "Suggested by the attendance rules",
  suggestedNone: "No suggestion now. Events a case has used are not " +
    "counted again.",
  rulesOff: "All rules are off. Turn one on in the rules and wording " +
    "page, with this client's own thresholds.",
  suggestLine: "{rule}: {count} events, next step {step}, last {day}",
  rulesNow: "Rules in force",
  ruleOn: "On: {n} within {days} days",
  ruleOff: "Off",
  casesTitle: "Cases",
  casesNone: "No case yet.",
  whatSeen: "What the rule saw",
  seenLine: "{rule}: {count} in the last {days} days.",
  evidence: "Dates counted",
  step: "Step on the ladder",
  nextStep: "Step after this one",
  lastEvent: "Latest event",
  event: "Event",
  booked: "Booked",
  discoverClock: "From the latest event to accusing",
  imposeClock: "From the statement to imposing",
  daysLeft: { one: "{count} day left", other: "{count} days left" },
  daysPast: { one: "{count} day past the limit",
    other: "{count} days past the limit" },
  minLate: "{count} min late",
  minWorked: "{count} min worked",
  ladderEnded: "Earlier letters have used every step of the ladder. The " +
    "next step is for HR to decide outside this page.",
  hrDecides: "Booking opens the case and gives the person written notice " +
    "of what is attributed. The limits shown are the regulation's clocks: " +
    "they never block, HR watches them.",
  decideTitle: "Decide",
  actionsTitle: "Where it stands",
  book: "Book the case",
  declineTitle: "Decline this suggested case",
  decline: "Decline",
  toastBooked: "Case booked. The person can now write a statement.",
  toastDeclined: "Suggestion declined and kept in the history.",
  openAttendance: "Open attendance",
  openAbsence: "Open absences",
  openCase: "Open the case",
  openSuggestion: "Open the suggestion",
  letterTitle: "Letter",
  letterEn: "English text",
  letterAr: "Arabic text",
  letterPrepared: "Prepared wording from this client's template.",
  letterEdited: "HR changed the prepared wording. This text is what is " +
    "held and printed.",
  letterPreviewNote: "The case is booked with this wording. HR can edit " +
    "it before signing off.",
  editLetter: "Edit the letter",
  saveLetter: "Save the letter",
  cancel: "Cancel",
  pdfNote: "The file prints the English text on the client's letterhead. " +
    "The Arabic text is read here on screen.",
  statementTitle: "Statement",
  noStatement: "No statement yet. The person is asked to write one, or " +
    "HR writes it down for them.",
  statementOwn: "Your statement: what happened, in your words",
  statementFor: "Statement given to HR for the person",
  recordStatement: "Record the statement",
  statementByPerson: "Written by {name} on {day}",
  statementByHr: "Written down by {name} for the person on {day}",
  toastStatement: "Statement recorded.",
  signOff: "Sign off and hold the letter",
  signOffNeedsStatement: "Record the statement first.",
  toastIssued: "Signed off. The letter is held in the file.",
  grievanceTitle: "Grievance",
  grievanceLabel: "Your grievance against this letter",
  fileGrievance: "File the grievance",
  toastGrievance: "Grievance filed. HR will answer it in writing.",
  outcomeTitle: "Outcome",
  noOutcome: "Not answered yet.",
  answerLabel: "Written answer to the grievance",
  sendAnswer: "Send the answer",
  toastAnswered: "Answer recorded.",
  revokeLabel: "Reason for taking the letter back",
  revoke: "Take the letter back",
  toastRevoked: "Letter taken back. It stays in the history.",
  revokedWhy: "Why it was taken back",
  declinedWhy: "Why it was declined",
  historyTitle: "History",
  ev_booked: "Booked by HR",
  ev_declined: "Declined by HR",
  ev_statement: "Statement recorded",
  ev_letter: "Letter wording edited",
  ev_issued: "Signed off and held",
  ev_grievance: "Grievance filed",
  ev_answered: "Grievance answered",
  ev_revoked: "Taken back",
  stSuggested: "Suggested",
  stDecided: "Decided",
  stBooked: "Booked",
  stIssued: "Held in the file",
  stRevoked: "Taken back",
  stDeclined: "Declined",
  rungCaution: "written caution",
  rungWarning: "written warning",
  ruleLate: "late arrival",
  ruleAbsence: "absence without a justification",
  ruleShort: "hours below the standard day",
  factsLate: { one: "{count} late arrival in the last {days} days, on " +
    "{dates}", other: "{count} late arrivals in the last {days} days, " +
    "on {dates}" },
  factsAbsence: { one: "{count} day of absence without a justification " +
    "in the last {days} days, on {dates}", other: "{count} days of " +
    "absence without a justification in the last {days} days, on " +
    "{dates}" },
  factsShort: { one: "{count} day worked below the standard day in the " +
    "last {days} days, on {dates}", other: "{count} days worked below " +
    "the standard day in the last {days} days, on {dates}" },
  nextRung: "If this happens again, the next step is a {rung}.",
  nextEnd: "If this happens again, a further step may follow under the " +
    "penalty regulation.",
  tplCaution: "{date}\n\nDisciplinary notice: {rung}\nReference " +
    "{reference}\n\nTo: {name}, {role}\nStaff number {number}\n\n" +
    "Dear {name},\n\n{company} gives you this {rung}.\n\nWhat is " +
    "attributed to you: {facts}.\n\nYou were told of this in writing and " +
    "your statement was heard. Your statement and this letter are kept " +
    "in your personal file. You may raise a grievance with the " +
    "management of {company} against this letter, and you will be told " +
    "the outcome.\n\n{next}\n\nYours sincerely,\n\nHuman Resources\n" +
    "{company}",
  tplWarning: "{date}\n\nDisciplinary notice: {rung}\nReference " +
    "{reference}\n\nTo: {name}, {role}\nStaff number {number}\n\n" +
    "Dear {name},\n\n{company} gives you this {rung}.\n\nWhat is " +
    "attributed to you: {facts}.\n\nYou were told of this in writing and " +
    "your statement was heard. Your statement and this letter are kept " +
    "in your personal file. You may raise a grievance with the " +
    "management of {company} against this letter, and you will be told " +
    "the outcome.\n\n{next}\n\nYours sincerely,\n\nHuman Resources\n" +
    "{company}",
  settingsTitle: "Warning rules and wording",
  settingsLede: "Set per client: which events count, how many, in how " +
    "many days, the steps of the ladder and the wording of each letter. " +
    "Each save is a numbered version in the audit trail.",
  settingsExample: "The values start as examples and every rule starts " +
    "off. Enter {theEmployer}'s own penalty regulation before turning a " +
    "rule on. The law fixes the procedure, not the numbers.",
  rulesTitle: "Rules",
  threshold: "Events that ask for a letter",
  window: "Within this many days",
  standardDay: "Standard working day, in hours",
  ladderTitle: "Ladder",
  ladderHelp: "An earlier letter in the file moves the next one up a " +
    "step. Only the two sanctions the law lists first are built.",
  stepN: "Step {n}",
  addStep: "Add a step",
  removeStep: "Remove the last step",
  notBuilt: "Not built: deduction from pay, suspension, loss of a raise " +
    "or promotion, and dismissal. Those stay with HR and the exit " +
    "routes, outside this page.",
  templatesTitle: "Letter wording",
  tokensHelp: "Words in braces are filled from the case: {tokens}",
  resetTemplate: "Use the prepared wording",
  saveSettings: "Save rules and wording",
  toastSettings: "Warning rules saved as a new version.",
  pdfTitle: "Disciplinary notice: {rung}",
  pdfDraft: "Draft: not yet signed off",
  pdfEmployee: "Employee",
  pdfRule: "Matter",
  profileLine: "Warnings",
  profileCount: "{n} on file",
  itemLabel: "Warning",
  itemSuggestTitle: "Suggested warning: {name}",
  itemSuggestWhat: "{name} has {count} events under the rule '{rule}' in " +
    "the last {days} days.",
  itemSuggestDone: "This suggestion has been decided.",
  itemSuggestWhy: "An attendance rule asks for a warning letter. Only HR " +
    "can book or decline it.",
  itemCaseTitle: "Warning case: {name}, {ref}",
  itemCaseWhat: "A {rung} for {name}, under the rule '{rule}'.",
  itemWhyBooked: "The statement and the sign-off are still to do.",
  itemWhyGrievance: "A grievance waits for a written answer.",
  howRead: "Read the dates the rule counted.",
  howBook: "Book the case, or decline it with a reason.",
  howStatement: "Record the person's statement.",
  howSignOff: "Sign off, so the letter is held in the file.",
  fixTitle: "Decide it",
  taskBooked: "Warning case {ref}: {name}",
  taskDetail: "Record the statement, then sign off.",
  taskGrievance: "Answer the grievance on {ref}: {name}",
  taskSuggest: "Suggested warning: {name}",
  taskSuggestDetail: "Open it to book the case or decline.",
  note_booked: "A disciplinary notice was booked for you",
  noteBody_booked: "Open it to read what is attributed to you and write " +
    "your statement.",
  note_issued: "A letter was signed off and held in your file",
  noteBody_issued: "You may raise a grievance against it.",
  note_revoked: "A letter in your file was taken back",
  noteBody_revoked: "It stays in the history.",
  noteGrievance: "Grievance filed on {ref}",
  noteGrievanceBody: "Answer it in writing.",
};

declare module "../types" {
  interface EnCatalogParts { warnings: typeof warnings }
}
