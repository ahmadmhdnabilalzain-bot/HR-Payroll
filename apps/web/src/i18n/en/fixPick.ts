/**
 * Walk-fix 6b: the words shown while a form field is still unchosen.
 * Each one is the placeholder of its field and the message beside it
 * when the person tries to send. Grouped by the form that uses them.
 */
export const fixPick = {
  // ---- time/more/Corrections (attendance correction) ----
  corrPerson: "Choose a person",
  corrDay: "Choose the day",
  corrState: "Choose what it should read",
  corrIn: "Choose the clock-in time",
  corrOut: "Choose the clock-out time",
  corrWhy: "Write the reason",
  // ---- me/MyAccess (access or role change) ----
  accessRole: "Choose a role",
  accessWhy: "Write why you need it",
} as const;

declare module "../types" {
  interface EnCatalogParts { fixPick: typeof fixPick }
}
