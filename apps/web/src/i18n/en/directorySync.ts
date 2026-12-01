/**
 * Directory sync (P1): keeping people and groups in step with the
 * bank's directory. Demo connectors only: fictional data, nothing sent.
 * A preview is prepared by HR, signed off by IT, then applied. Nothing
 * is ever deleted; a leaver's account is only proposed for disable.
 */
export const directorySync = {
  title: "Directory sync",
  lede: "Keep people and groups in step with the company directory. " +
    "Nothing changes until IT signs off the preview.",
  switch: "Directory sync setup switch",
  switchLabel: "Directory sync is on",
  switchHelp: "Off by default. While it is off, nothing is read, " +
    "previewed or changed.",
  demoNote: "Demo connectors only: fictional directory traffic. Nothing " +
    "is sent to a real directory.",
  readOnly: "You can read this page. HR and the General manager change " +
    "it; IT signs off and applies.",
  connectors: "Connectors",
  connectorsHelp: "Choose the directory to read. Both are Demo " +
    "connectors with fictional data.",
  demoTag: "Demo connector",
  mapping: "Attribute mapping",
  mappingHelp: "Which directory attribute fills which employee field.",
  joinKey: "Join key: the staff number, fixed. Every account is matched " +
    "on it.",
  notSynced: "Not synced",
  groupMapping: "Directory groups to seats",
  groupMappingHelp: "A seat is an access role from the access model. " +
    "Each group gives at most one seat.",
  notMapped: "Not mapped",
  rules: "Conflict rules",
  rulesHelp: "When a field differs, the side that wins is copied across. " +
    "A field with no winner is flagged and never applied.",
  ruleField: "Field",
  ruleWinner: "Side that wins",
  save: "Save mapping",
  toRun: "Preview and sign-off",
  toLog: "Run log",
  toSetup: "Open setup",
  "attr.displayName": "Display name",
  "attr.mail": "Mail",
  "attr.department": "Department",
  "attr.jobTitle": "Job title",
  "attr.manager": "Manager",
  "attr.groups": "Groups",
  "field.name": "Name",
  "field.email": "Email",
  "field.department": "Department",
  "field.jobTitle": "Job title",
  "field.managerNumber": "Line manager (staff number)",
  "field.seat": "Seat",
  "win.directory": "Directory wins",
  "win.hr": "HR wins",
  "win.flag": "Flag, do not apply",
  runTitle: "Preview and sign-off",
  runLede: "HR prepares a preview from the current data. IT signs it " +
    "off, and only then does it apply.",
  offLine: "Directory sync is off. Nothing is read, previewed or changed " +
    "until it is turned on in Setup.",
  dryRun: "Dry run: preview and log only. A dry run is never signed off " +
    "or applied.",
  prepare: "Prepare preview",
  signOff: "Sign off this preview",
  decline: "Decline",
  apply: "Apply the signed-off preview",
  previewTitle: "Preview",
  previewNow: "The preview as it stands now. Preparing it logs it for IT.",
  previewRun: "Run {ref}: {status}. This is the preview IT signs off.",
  previewNote: "Identity fields only. No salary, amount or payment is " +
    "shown or logged here.",
  autoNone: "Nothing is disabled on its own. A disable waits here for IT " +
    "sign-off.",
  counts: "{create} to create, {update} to update, {disable} to disable, " +
    "{conflicts} conflicts, {flags} flags.",
  whyCounts: "Why these figures: each count is the number of rows in " +
    "this preview, one row per person and field. Nothing is estimated.",
  secCreate: "To create (joiners)",
  whyCreate: "Active in HR with no directory account yet. Created with " +
    "the groups of their seat.",
  secUpdate: "To update (changed fields)",
  whyUpdate: "A field differs and a side wins it. The winning value is " +
    "copied across.",
  sideHr: "HR takes the directory value",
  sideDir: "Directory takes the HR value",
  secDisable: "To disable (leavers, proposed)",
  whyDisable: "Left in HR while the account is still on. Proposed only: " +
    "an account is never disabled on its own.",
  secConflicts: "Conflicts (no winner rule, not applied)",
  whyConflicts: "A field differs and has no winner rule. It is shown for " +
    "a person to decide.",
  secFlags: "Flags",
  whyFlags: "Each flag needs a person to look at it. Nothing is changed " +
    "for a flag.",
  flagDisabled: "Account off in the directory, person active in HR. " +
    "Flagged to HR.",
  flagUnmatched: "Directory account with no HR record. Kept, not changed.",
  none: "None.",
  "status.prepared": "Waiting for IT sign-off",
  "status.signed-off": "Signed off by IT, not yet applied",
  "status.applied": "Applied",
  "status.declined": "Declined, nothing applied",
  "status.dry-run": "Dry run, nothing applied",
  runsTitle: "Runs",
  runsNone: "No runs yet.",
  colRun: "Run",
  colWhen: "When",
  colWho: "Who",
  colStatus: "Status",
  colLine: "Line",
  colRole: "Role",
  colWhat: "What",
  colDetail: "Detail",
  logTitle: "Run log",
  logLede: "Every switch, mapping, preview, sign-off and apply is a line " +
    "here. Lines are never changed or removed.",
  logNone: "Nothing has been logged yet.",
  "what.setting": "Switch",
  "what.mapping": "Mapping and rules saved",
  "what.prepare": "Preview prepared",
  "what.signoff": "Signed off",
  "what.decline": "Declined",
  "what.apply": "Applied",
  onWord: "on",
  offWord: "off",
  "msg.prepared": "Preview prepared. Nothing is applied from it without " +
    "IT sign-off.",
  "msg.signedOff": "Signed off by IT. Apply is now open to IT.",
  "msg.declined": "Declined. Nothing was applied.",
  "msg.applied": "Applied: {hr} HR fields, {directory} directory fields, " +
    "{created} accounts created, {disabled} accounts disabled.",
  "role.hr": "HR",
  "role.gm": "General manager",
  "role.it": "IT",
  "role.manager": "Manager",
  "role.employee": "Employee",
  "why.off": "Turn directory sync on in Setup first.",
  "why.role": "Your role cannot do this step.",
  "why.runOpen": "A preview is already waiting. Sign it off or decline " +
    "it first.",
  "why.notPrepared": "This run is not waiting for sign-off.",
  "why.dryRun": "A dry run is never signed off or applied.",
  "why.notSigned": "Only a signed-off preview can apply.",
  "why.noRun": "That run does not exist.",
  "why.nothing": "This preview has nothing to apply.",
  "why.mismatch": "The preview changed. Prepare it again.",
  "flag.title": "{name}: directory account is off",
  "flag.body": "HR has this person active, but their directory account is " +
    "disabled. Ask IT to check it. Nothing has been changed.",
  "task.title": "Check directory account: {name}",
  "task.body": "The directory account is off while HR has the person " +
    "active. Open the preview and check it with IT.",
};

declare module "../types" {
  interface EnCatalogParts { directorySync: typeof directorySync }
}
