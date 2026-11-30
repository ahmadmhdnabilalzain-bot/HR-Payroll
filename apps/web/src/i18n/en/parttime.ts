/**
 * Part-time workers and the probation check. Every figure is a
 * preview worked out as we read the rules, from hours the company
 * types. Nothing here changes a payslip, a leave balance or a figure.
 */
export const parttime = {
  navHours: "Part-time workers",
  navProbation: "Probation check",
  ptTitle: "Part-time workers",
  ptLede: "Record each person's contract hours a week and see their " +
    "annual leave and gratuity share as a preview. Preview only: the " +
    "company's leave policy decides.",
  open: "Open",
  back: "Back to part-time workers",
  backProbation: "Back to the probation check",
  explain: "Explain",
  exOwn: "Worked out as we read it, from the hours and dates on record.",
  notComputed: "Not computed",
  noPeople: "There are no people on file.",
  weekTitle: "The company's full-time week",
  weekLede: "Your own figure for a full-time week, in hours. The " +
    "product holds no full-time week of its own.",
  weekLabel: "Full-time week, hours",
  weekSave: "Save the full-time week",
  weekClear: "Clear it",
  weekSaved: "Full-time week saved.",
  weekCleared: "Full-time week cleared.",
  weekNone: "Full-time week not set: previews cannot be worked out yet.",
  weekNow: "The company's full-time week: {hours} hours.",
  weekBad: "Enter hours above 0, with at most two decimals.",
  colPerson: "Person",
  colDept: "Department",
  colHours: "Contract hours a week",
  colShare: "Share of full-time",
  fullTime: "Full-time (no hours set)",
  hoursOf: "{hours} hours",
  personTitle: "Part-time: {name}",
  hoursTitle: "Contract hours",
  hoursLabel: "Contract hours a week",
  hoursSave: "Save the hours",
  hoursClear: "Clear (full-time)",
  hoursSaved: "Contract hours saved.",
  hoursCleared: "Contract hours cleared.",
  whyBad: "Enter hours above 0, with at most two decimals.",
  whyNeedWeek: "Set the company's full-time week first.",
  whyNotPart: "Contract hours must be under the full-time week.",
  previewTitle: "Preview only",
  previewNote: "Preview only; the company's leave policy decides. " +
    "Nothing here changes a payslip, a leave balance or any figure.",
  noHours: "No contract hours set for this person, so there is " +
    "nothing to preview.",
  ratioLine: "Contract hours are {share} of a full-time week.",
  leaveTitle: "Annual leave, pro rata by hours",
  leaveDays: "{days} working days a year",
  leaveFull: "Full-time annual leave used: {days} days.",
  leaveMin: "The five working day minimum applies here.",
  leaveEq: "About {days} working days a week, at most 8 hours a day.",
  gratTitle: "Gratuity share",
  gratAsOf: "If service ended on {date}",
  gratFull: "Full-time gratuity of the same service: {amount}",
  gratNone: "No gratuity under these rules: under a year of service, " +
    "or outside the Labour Law gratuity (for example UAE nationals).",
  srcLeave: "Source: Decree-Law 33 of 2021, Arts 7 and 29(2); " +
    "Executive Regulation Art 18. Status: confirmed, as we read it. " +
    "Sick and other leave for part-time workers is not addressed.",
  srcGrat: "Source: Executive Regulation Art 30. Status: confirmed, as " +
    "we read it. No separate ministerial resolution was found.",
  exLeaveTitle: "How the leave preview is worked out",
  exLeave1: "Contract hours {hours} over a full-time week of {week} " +
    "hours is {share}.",
  exLeave2: "That share of the full-time {days} days, a part of a day " +
    "counted as a full day, gives {days2} days.",
  exLeave3: "Never under five working days a year, as we read ER Art 18.",
  exLeave4: "Sick and other leave for part-time workers is not " +
    "addressed.",
  exGratTitle: "How the gratuity share is worked out",
  exGrat1: "The full-time gratuity of the same service is {amount}, " +
    "worked out as for any worker.",
  exGrat2: "Times the share of {share} gives {part}, as we read ER Art " +
    "30(1).",
  exGrat3: "The basic on record is read as the full-time basic, and " +
    "the share is taken as constant over the service.",
  exGrat4: "None under a year of service or for temporary employment " +
    "(ER Art 30(2)). This preview assumes a permanent contract.",
  probTitle: "Probation check",
  probLede: "Each person's probation on file and any the company " +
    "records. As we read it, DL 33 Art 9: no more than six months, " +
    "and once with one employer.",
  noProb: "No probation records on file.",
  colJoined: "Joined",
  colProbEnd: "Probation ends",
  colMonths: "Months",
  colFlags: "Check",
  colCounts: "Counted in service",
  flagNoPack: "Not checked: no rule pack for dates before 2022-02-02",
  flagSecond: "Second probation, same employer",
  flagOver: "Over six months",
  flagNone: "No flag",
  counts: "{n} counted within the service period",
  countsNone: "None yet",
  recTitle: "Record a probation",
  recLede: "A second probation with the same employer is refused. " +
    "Record it only if it was with a different employer or separate " +
    "company, with a note.",
  fPerson: "Person",
  fPick: "Choose a person",
  fStart: "Start date",
  fMonths: "Months",
  fOther: "Different employer or separate company",
  fNote: "Note (needed for a different employer or separate company)",
  recGo: "Record the probation",
  recorded: "Probation recorded.",
  voided: "Probation record voided. It stays on file.",
  refuseSecond: "Not recorded. As we read it, DL 33 Art 9(2): a worker " +
    "may not be appointed under probation more than once with one " +
    "employer. If it was a different employer or separate company, tick " +
    "the box and add a note.",
  refuseOver: "Not recorded. As we read it, DL 33 Art 9(1): a " +
    "probation may not exceed six months.",
  refuseNote: "Add a note naming the different employer or separate company.",
  refuseDate: "Enter a start date.",
  refuseMonths: "Enter the months, a whole number of at least 1.",
  refusePerson: "Choose a person.",
  logTitle: "Probations recorded here",
  logNone: "None recorded here yet.",
  logLine: "From {start}, {months} months",
  logOther: "different employer or separate company",
  voidBtn: "Void",
  voidReason: "Reason for voiding",
  voidGo: "Void this record",
  voidNeed: "Add a reason.",
  voidedTag: "Voided",
  probPerson: "Probation of {name}",
  probWorkforce: "{start} to {end}, {months} " +
    "months",
  probEnded: "ended",
  probRunning: "running",
  srcProb: "Source: Decree-Law 33 of 2021 Art 9(1) and 9(2). Status: " +
    "confirmed, as we read it. The text does not address a new " +
    "probation at a new employer.",
  exProbTitle: "How the probation check is worked out",
  exProb1: "{n} probation(s) with this employer on file.",
  exProb2: "Art 9(2): a second one with the same employer is flagged.",
  exProb3: "Art 9(1): over six months is flagged.",
  exProb4: "Art 9(2): a probation that was passed counts within the " +
    "service period: {n} counted.",
  linksTitle: "Part-time and probation",
} as const;

declare module "../types" {
  interface EnCatalogParts { parttime: typeof parttime }
}
