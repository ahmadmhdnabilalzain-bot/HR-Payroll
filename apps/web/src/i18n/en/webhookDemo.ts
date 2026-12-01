/** Webhook demo: event types, signed deliveries, add-endpoint flow. */
export const webhookDemo = {
  // ---- event types ----
  evTitle: "Webhook event types",
  evLede: "Every event this system can send. Events carry ids only: a " +
    "receiver fetches the details with an API key.",
  evPayRun: "Pay run signed off",
  evEmployeeCreated: "New starter added",
  evEmployeeUpdated: "Employee details changed",
  evLeaveRequested: "Leave requested",
  evLeaveDecided: "Leave signed off",
  evExpenseDecided: "Expense claim decided",
  evPing: "Test event (ping)",
  evCarryIds: "Carries the event id, the time, the company id and the " +
    "id of {entity}. Nothing else.",
  evCarryOutcome: "Carries the event id, the time, the company id, the " +
    "id of {entity} and the outcome: signed off, rejected or returned.",
  evEntityEmployee: "an employee",
  evEntityLeave: "a leave request",
  evEntityPayRun: "a pay run",
  evEntityExpense: "an expense claim",
  evEntityEndpoint: "an endpoint",
  evSentBy: "Sent by",
  evSentNone: "No endpoint sends this yet.",
  evPreview: "Example body",
  evPreviewNote: "This is the whole body. The ids are made up.",
  evAddLink: "Add an endpoint",
  evBackHooks: "Back to webhooks",
  // ---- signed delivery ----
  signTab: "Signed delivery",
  signLede: "The headers and body exactly as they were sent. Check a " +
    "delivery to see it came from this system.",
  signPick: "Delivery",
  signHeaders: "Headers",
  signBody: "Body",
  signHow: "To verify: compute HMAC-SHA256 over the event id, the " +
    "timestamp and the body, joined with dots, using the signing secret. " +
    "Compare it with the v1 value in the signature header. Reject a " +
    "timestamp more than 300 seconds old, and an id you have seen before.",
  signVerify: "Verify this delivery",
  signTamper: "Change one character of the body first",
  signMatches: "Signature matches",
  signNoMatch: "Does not match",
  signNote: "The check runs in this browser with the demo signing secret. " +
    "The secret is never shown here and never sent.",
  signNoSubtle: "This page cannot check signatures. Open it on a secure " +
    "(https) address to check them.",
  signPaste: "Paste this endpoint's signing secret",
  signWrong: "That is not this endpoint's secret.",
  signNoSecret: "This endpoint's secret was not kept in this demo, so its " +
    "deliveries cannot be checked here. Add an endpoint to check one.",
  replayBtn: "Replay this delivery",
  replayNote: "Replay sends the same event to this endpoint again. " +
    "Nothing leaves this demo.",
  replayDone: "Replay queued. Nothing is sent outside your browser.",
  replayStamp: "Replayed {stamp}",
  retryTitle: "Retry schedule",
  retryNote: "After a failed delivery we try again 1, 5, 30, 120, 360, " +
    "720 and 1440 minutes later: eight attempts in all. An endpoint " +
    "pauses after 5 failed deliveries.",
  receiverTitle: "Demo receiver",
  receiverLede: "What this endpoint received in the demo. It is a demo: " +
    "no request is sent to the address.",
  receiverEmpty: "Nothing received yet.",
  receiverStatus: "HTTP {code}",
  receiverAt: "Time",
  // ---- add an endpoint ----
  addTitle: "Add an endpoint",
  addLede: "Sends the events you choose to an address you run. A company " +
    "can have 10 endpoints.",
  addFull: "This company has 10 endpoints, the most allowed. No more can " +
    "be added.",
  addName: "Name",
  addUrl: "Address",
  addUrlRule: "The address must start with https:// and name a public " +
    "host. Addresses on this computer (localhost) and on a private " +
    "network (for example 10.x.x.x, 192.168.x.x or 172.16.x.x to " +
    "172.31.x.x) are refused.",
  errNotHttps: "Use an address that starts with https://.",
  errNotUrl: "That is not a web address.",
  errLocal: "Localhost and this computer's own addresses are not allowed.",
  errPrivate: "Private network addresses are not allowed.",
  addEvents: "Events",
  addEventsRule: "Choose between 1 and 6 events.",
  errEventsMin: "Choose at least one event.",
  errEventsMax: "Choose no more than 6 events.",
  addSubmit: "Add endpoint",
  addAdded: "Endpoint added.",
  secretTitle: "Signing secret",
  secretOnce: "This secret is shown once. Copy it now and keep it with " +
    "your receiver. After you confirm, only a masked form is shown.",
  secretCopy: "Copy secret",
  secretCopied: "Copied",
  secretSaved: "I have saved this secret",
  secretDone: "Done",
  secretMasked: "Masked: {masked}",
  nameDefault: "Demo endpoint {n}",
} as const;

declare module "../types" {
  interface EnCatalogParts { webhookDemo: typeof webhookDemo }
}
