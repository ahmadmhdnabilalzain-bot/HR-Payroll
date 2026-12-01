/** UAE Pass demo connector: sign-in button and Setup switch. */
export const secUaePass = {
  buttonLabel: "Sign in with UAE Pass (Demo connector)",
  demoNote: "Demo connector. No UAE Pass service is contacted, and no " +
    "authority has accepted this connector.",
  formTitle: "Link an Emirates ID to a demo person",
  idLabel: "Emirates ID",
  idHint: "15 digits, or 784-YYYY-NNNNNNN-C. Example: 784-1990-1234567-1",
  personLabel: "Demo person to sign in as",
  submit: "Link and sign in",
  cancel: "Cancel",
  errInvalid: "Enter an Emirates ID: 15 digits, or 784-YYYY-NNNNNNN-C.",
  errDisabled: "UAE Pass sign-in is switched off in Setup.",
  errAlready: "This demo person is already linked to a different Emirates ID.",
  errInUse: "This Emirates ID is already linked to another demo person.",
  errUnavailable: "This browser cannot check the ID here. Try a secure page.",
  setupTitle: "UAE Pass sign-in",
  setupLede: "Adds a Sign in with UAE Pass button to the sign-in " +
    "screen. Off by default.",
  on: "On",
  off: "Off",
  featureStatus: "UAE Pass sign-in is {state}.",
  featureHelp: "It is turned on or off in Setup > Feature switches. " +
    "Only HR and the General manager change it there.",
  featureLink: "Open Feature switches",
} as const;

declare module "../types" {
  interface EnCatalogParts { secUaePass: typeof secUaePass }
}
