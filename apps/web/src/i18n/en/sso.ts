/**
 * Single sign-on (row 1): the Setup page, the demo identity provider and
 * the sign-in screen option. Demo copy only: no real service is called.
 */
export const sso = {
  setupTitle: "Single sign-on",
  setupLede: "Let people sign in with their company account. This is a " +
    "demo: no real identity provider is called.",
  onTitle: "Company account sign-in",
  switchOn: "Single sign-on on",
  switchOnHelp: "People can sign in with their company account (Demo " +
    "identity provider) as well as the usual way.",
  switchOffHelp: "Off: people sign in as before. No company account " +
    "option shows on the sign-in screen.",
  toastOn: "Single sign-on is on",
  toastOff: "Single sign-on is off",
  saved: "Sign-in settings saved",
  idpSection: "Identity provider",
  issuer: "Issuer",
  clientRefHelp: "Client ID: stored in the company's secret store as " +
    "{ref}. The value is never shown or asked for here.",
  claim: "Claim that names the person",
  claimEmail: "E-mail (email)",
  claimUpn: "User principal name (upn)",
  claimHelp: "The claim must equal the person's work e-mail in the " +
    "directory.",
  domains: "Allowed domains",
  domainsHelp: "Separate with commas. Accounts from other domains are " +
    "refused.",
  save: "Save",
  requireSection: "Required sign-in",
  breakGlass: "Break-glass account",
  breakGlassNone: "None",
  breakGlassHelp: "An HR administrator who can still sign in if the " +
    "provider is down. Required sign-in needs one.",
  requireOn: "Require single sign-on",
  requireHelp: "Everyone else must use the company account. The " +
    "break-glass account still signs in directly.",
  testSection: "Test sign-in",
  testNeedsOn: "Turn single sign-on on to test it.",
  test: "Test sign-in",
  testNote: "A test signs nobody in. It shows what would happen.",
  log: "Sign-in log",
  logEmpty: "No sign-in attempts yet.",
  colWhen: "Date",
  colAccount: "Account",
  colOutcome: "Outcome",
  colReason: "Reason",
  colPerson: "Person",
  outAllowed: "Allowed",
  outRefused: "Refused",
  idpTitle: "Demo identity provider",
  idpLede: "A fictional provider for this demo. Pick an account, then " +
    "return to the product.",
  accMapped: "Mapped and active",
  accJoiner: "Not in the directory",
  accDisabled: "Mapped but disabled",
  accOutsider: "Outside the allowed domains",
  idpReturn: "Return to the product",
  idpCancel: "Cancel",
  resultOk: "Allowed: the account matches a person who is active.",
  resultRefused: "Refused: {reason}.",
  reasonState: "the sign-in state does not match",
  reasonIssuer: "the identity provider is not the configured one",
  reasonAudience: "the sign-in was made for another app",
  reasonClaim: "the account does not match the configured claim",
  reasonDomain: "the domain is not allowed",
  reasonNotMapped: "the account is not in the directory",
  reasonDisabled: "the person is disabled",
  again: "Try again",
  close: "Close",
  signInHead: "Company account",
  signInButton: "Sign in with your company account (Demo identity provider)",
  stateOff: "Not set up",
  stateDemo: "Configured, demo",
  stateRequired: "Required",
};

declare module "../types" {
  interface EnCatalogParts { sso: typeof sso }
}
