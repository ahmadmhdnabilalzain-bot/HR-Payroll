/** ER case for sick leave and misconduct (DL 33/2021 Art 31(4); ER
 * 1/2022 Art 20, as we read it). HR records a finding; nothing here
 * decides misconduct or makes a day unpaid by itself. */
export const ersick = {
  title: "ER cases: sick leave",
  lede: "Sick leave is not paid when the illness results from the " +
    "worker's misconduct, as we read the law. HR opens a case from a " +
    "sick absence, collects the evidence and records its own finding. " +
    "Nothing is decided or changed by itself.",
  sickTitle: "Sick absences",
  sickNone: "No sick absences to raise a case on.",
  sickLine: "{from} to {to}: {count} working days",
  raise: "Raise an ER case",
  openIt: "Open case {ref}",
  openList: "Sick leave cases",
  raiseHead: "Raise an ER case: {name}",
  raiseLede: "Choose the ground the law lists and note which evidence " +
    "is held. Opening a case only records them. HR finds and signs off " +
    "later.",
  raiseGone: "This sick absence is not here, or a case is already open " +
    "on it.",
  raiseOverlap: "A case is already open on one of these days, so no " +
    "second case was opened. Open that case instead.",
  notYours: "This page is open to HR and the General manager only.",
  groundTitle: "Ground",
  ground_alcohol: "Illness from alcohol or drugs",
  ground_safety: "Illness from breaking safety instructions",
  groundNote_alcohol: "The authority's report is required for this " +
    "ground.",
  groundNote_safety: "The safety instruction that was given should be " +
    "named in the finding.",
  evidenceTitle: "Evidence checklist",
  chk_authority: "The authority's report",
  chk_statement: "The worker's written statement or hearing",
  chk_awareness: "The worker's confirmed awareness of the safety " +
    "instruction",
  chk_medical: "The medical report",
  required: "Needed",
  optional: "Kept if held",
  heldYes: "Held",
  heldNo: "Not held",
  daysTitle: "Sick days the case is about",
  openCase: "Open the case",
  toastOpened: "Case opened. The worker can now give a statement.",
  caseTitle: "ER case: sick leave",
  caseHead: "{name}: {ref}",
  caseLede: "The steps follow the warnings flow: evidence, the worker's " +
    "statement, HR's finding, then sign-off. HR records the decision. " +
    "The system does not decide misconduct.",
  groundLine: "Ground: {ground}",
  evidenceSave: "Save the checklist",
  toastEvidence: "Checklist saved.",
  findingTitle: "HR's finding",
  findingNone: "No finding yet.",
  findingPaid: "HR found no misconduct: the sick days stay as they are.",
  findingUnpaid: "HR found {count} sick days unpaid: {dates}.",
  findingBy: "{name} on {day}.",
  findingLabel: "Finding",
  optPaid: "No misconduct found: the days stay as they are",
  optUnpaid: "The illness results from misconduct: the days are unpaid",
  findingDays: "Days found unpaid",
  findingNote: "Reasons for the finding",
  record: "Record the finding",
  toastFinding: "Finding recorded. Sign off to close the case.",
  needStatement: "Record the worker's statement first.",
  needAuthority: "An unpaid finding on this ground needs the " +
    "authority's report to be held.",
  needAwareness: "An unpaid finding on this ground needs the worker's " +
    "confirmed awareness of the safety instruction.",
  needFinding: "Record the finding first.",
  signOff: "Sign off the case",
  toastSigned: "Signed off. The case is held in the file.",
  effectTitle: "Effect on pay",
  effectNone: "No effect on pay.",
  effectPending: "None until HR records a finding and signs off.",
  effectOn: "Payroll may read {count} sick days as unpaid: {dates}.",
  effectNote: "Payroll reads this record. It is not changed here.",
  openAbsence: "Open the sick absence",
  rulesOpen: "Rules used",
  rulesIntro: "As we read the law. Read the official text before you " +
    "rely on it.",
  rule1: "Decree-Law 33/2021, Article 31(4): sick leave is not paid when " +
    "the illness results from the worker's misconduct, in the cases the " +
    "Executive Regulation lists.",
  rule2: "Executive Regulation 1/2022, Article 20: no sick leave pay for " +
    "an illness caused by alcohol or drugs (the authority's report is " +
    "required) or by breaking safety instructions.",
  rule3: "The case records HR's decision and is not legal advice. HR " +
    "keeps the finding, the statement and the evidence.",
  linkDl: "Decree-Law 33/2021 on the official page",
  linkEr: "Executive Regulation 1/2022 on the official page",
  ev_evidence: "Checklist saved",
  ev_finding: "Finding recorded",
  itemWhat: "ER case on the sick leave of {name}.",
  itemWhyBooked: "The statement, the evidence and HR's finding are open.",
  itemHow1: "Record the worker's statement and the evidence held.",
  itemHow2: "Record HR's finding, then sign off.",
  listLine: "Sick leave · {ground}",
  taskBooked: "ER case {ref} for {name}: statement and finding",
  taskDetail: "Record the statement and the evidence, then HR's finding.",
  noteBooked: "HR opened a case about your sick leave",
  noteBookedBody: "You may give your written statement on the case.",
  noteIssued: "The case about your sick leave is closed",
  noteIssuedBody: "HR signed off its finding. Open it to read it.",
  noteRevoked: "The case about your sick leave was taken back",
  noteRevokedBody: "HR took the case back. It stays in the history.",
} as const;

declare module "../types" {
  interface EnCatalogParts { ersick: typeof ersick }
}
