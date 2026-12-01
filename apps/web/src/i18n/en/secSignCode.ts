/** Mobile-code sign-in step and its Setup switch. */
export const secSignCode = {
  stepTitle: "Enter the code we send to your phone",
  stepLede: "A six-digit code is texted to the mobile number on " +
    "your account. It lasts five minutes.",
  send: "Send code",
  sending: "Sending the code",
  sentTo: "Code sent to {to}",
  digit: "Digit {n} of six",
  check: "Check code",
  resendIn: "Send a new code in {s} s",
  resend: "Send a new code",
  wrong: "That code is not right. {tries} tries left.",
  expired: "This code has expired. Send a new one.",
  locked: "Too many tries. Send a new code to start again.",
  resendSoon: "Wait a moment before sending another code.",
  sendFailed: "The code could not be sent. Try again.",
  demoHead: "Demo SMS connector",
  demoNote: "Demo only. No text message is sent. This is the code " +
    "the demo would have texted.",
  demoCode: "Code for {to}: {code}",
  back: "Back to the list",
  setupTitle: "Sign-in with a mobile code",
  setupLede: "Adds a one-time code step after the person is chosen " +
    "at sign-in. Off by default.",
  setupOn: "On",
  setupOff: "Off",
  setupHead: "Mobile code",
  featureStatus: "The mobile code at sign-in is {state}.",
  featureHelp: "It is turned on or off in Setup > Feature switches. " +
    "Only HR and the General manager change it there.",
  featureLink: "Open Feature switches",
} as const;

declare module "../types" {
  interface EnCatalogParts { secSignCode: typeof secSignCode }
}
