import type { EnNamespace } from "../types";

/** Duty resumption after long leave. */
export const resume = {
  title: "Back from long leave",
  lede: "People on leave of {n} calendar days or more, when they are " +
    "expected back, and HR's record of the return.",
  minLabel: "Long leave starts at, in calendar days",
  minHelp: "A company setting, chosen by this company. Until it is " +
    "saved: 14.",
  save: "Save",
  saved: "Long leave setting saved",
  noVersion: "No version saved yet.",
  version: "Version {n}, saved {on}",
  none: "No one is on long leave or back from it.",
  colPerson: "Person",
  colLeave: "Leave",
  colBack: "Expected back",
  colStatus: "Status",
  leaveDates: "{from} to {to}, {days} days",
  statusAway: "On leave",
  statusSeen: "Attendance logged {date}: record the return",
  statusBack: "Back on {date}",
  statusNotBack: "Not back",
  notBack: "Not back after long leave: {n}",
  backOn: "Back at work on",
  note: "Note (optional)",
  confirm: "Record return",
  undo: "Take back",
  confirmed: "Return recorded",
  undone: "Return taken back",
  outside: "Only HR and the General manager read this page.",
  readOnly: "The General manager reads; HR records a return.",
} satisfies EnNamespace;

declare module "../types" {
  interface EnCatalogParts { resume: typeof resume }
}
