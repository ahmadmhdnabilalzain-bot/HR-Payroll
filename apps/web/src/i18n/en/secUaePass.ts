/** UAE Pass demo connector: sign-in button and Setup switch. */
export const secUaePass = {
  buttonLabel: "Sign in with UAE Pass (Demo connector)",
  demoNote: "Demo connector. No UAE Pass service is contacted, and no " +
    "authority has accepted this connector.",
  panelTitle: "Sign in with the demo identity",
  panelLede: "The demo identity provider returns one fictional identity. " +
    "You are signed in as the person it is linked to.",
  submit: "Continue",
  cancel: "Cancel",
  errNoMatch: "UAE Pass could not sign you in. Try another way to sign " +
    "in, or ask HR for help.",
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
