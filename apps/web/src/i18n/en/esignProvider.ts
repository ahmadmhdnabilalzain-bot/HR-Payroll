/** Digital signature providers: the registry, sending and status. */
export const esignProvider = {
  // ---- registry and switch (Setup) ----
  setupTitle: "Signature providers",
  setupLede: "Documents can be signed through an outside signature " +
    "service. Built-in signing stays the default and the fallback.",
  registryTitle: "Provider registry",
  registryLede: "Each provider is listed with the kind of connection it uses.",
  providerName: "Demo signature provider",
  connectorName: "Demo connector",
  providerNote: "The Demo connector reaches no signature service. " +
    "Envelopes, status and signed files are fictional.",
  switchLabel: "Use signature providers",
  switchOn: "On",
  switchOff: "Off",
  switchHelp: "Off is the default. With the switch off, every document " +
    "is signed in the built-in way.",
  offLine: "Signature providers are off. Documents are signed in the " +
    "built-in way.",
  toastOn: "Signature providers are on.",
  toastOff: "Signature providers are off.",
  // ---- sending ----
  sendTitle: "Send for signature",
  sendLede: "Choose the route for each document and send it. A send that " +
    "cannot go is kept in the built-in way, with the reason.",
  sendNone: "No documents are waiting for signature.",
  colDocument: "Document",
  colRoute: "Route",
  chainLabel: "Signing order",
  routeProvider: "Demo signature provider",
  routeBuiltIn: "Built-in signing",
  sendButton: "Send",
  sentToast: "Sent. Envelope {id}.",
  keptToast: "Kept in built-in signing.",
  sentLine: "Sent to the Demo signature provider, envelope {id}.",
  keptLine: "In built-in signing: {reason}.",
  reasonChosen: "the built-in way was chosen",
  reasonSwitchedOff: "signature providers are switched off",
  reasonUnavailable: "the connector does not answer",
  reasonSendFailed: "the provider refused the send",
  openBuiltIn: "Sign in the built-in way",
  sendAgain: "Send again to the provider",
  // ---- status ----
  statusTitle: "Signature status",
  statusLede: "Each document sent for signature, with where its envelope " +
    "stands.",
  statusEmpty: "Nothing has been sent for signature yet.",
  colState: "Provider state",
  colChanged: "Last changed",
  stateSent: "Sent",
  stateViewed: "Viewed",
  stateSigned: "Signed",
  stateBuiltIn: "Built-in",
  outCount: "Out for signature",
  outWhy: "Why this figure",
  outWhyText: "Counts documents whose latest send went to the provider " +
    "and is not signed yet.",
  panelProvider: "Provider",
  panelEnvelope: "Envelope",
  panelRoute: "Route",
  panelState: "State",
  panelChecks: "Status checks: {n}",
  checkStatus: "Check status",
  checkNote: "Each check moves the demo one step: sent, then viewed, " +
    "then signed.",
  checksWhy: "Each status check adds one to the count. The demo moves one " +
    "step per check.",
  statusToast: "Status checked: {state}.",
  signedFile: "Signed file",
  signedFileNote: "A demo copy as plain text, kept on the document.",
  certTitle: "Certificate record",
  certNote: "A record of the exchange. It is not a qualified certificate.",
  certFingerprint: "Fingerprint (SHA-256, demo fixture)",
  certSigners: "Signers",
  signedAt: "Signed {date}, {time}",
  certRecorded: "Recorded {date}, {time}",
  sentAt: "Sent {date}, {time}",
  historyTitle: "History",
  historyNote: "Every send and check stays on record. An older envelope " +
    "is superseded by a newer send.",
  superseded: "Superseded",
  current: "Current",
  notFound: "No signature record for this document.",
};

declare module "../types" {
  interface EnCatalogParts { esignProvider: typeof esignProvider }
}
