import type { EnNamespace } from "../types";

/** Chat and messaging notices: the switch, connectors, routing, the log,
 * sign-off requests and replies, and each person's own switches. Every
 * connector is a Demo connector: nothing reaches anyone. */
export const noticeChannels = {
  title: "Chat and messaging notices",
  lede: "Notices and sign-off requests can reach a chat tool, a messaging " +
    "app or SMS. Every connector here is a Demo connector: nothing reaches " +
    "anyone.",
  switchTitle: "Switch",
  switchOn: "Chat and messaging notices are on",
  switchOff: "Chat and messaging notices are off",
  switchHelp: "Off by default. While it is off, nothing goes out, whatever " +
    "each person has turned on.",
  switchSaved: "Switch saved. Nothing is sent to anyone.",
  demoLine: "Demo connectors only: nothing is sent to anyone.",
  hrCannot: "HR cannot turn a connector on for anyone. Each person turns it " +
    "on for their own address, after a confirmation, and can turn it off at " +
    "any time.",
  off: "Chat and messaging notices are off for the company. HR turns them " +
    "on in Setup.",
  connectors: "Connectors",
  "ch.chatA": "Chat tool A",
  "ch.chatB": "Chat tool B",
  "ch.app": "Messaging app (Demo connector)",
  "ch.sms": "SMS (Demo connector)",
  "chHelp.chat": "Notices and sign-off requests. A reply of 1 or 2 works " +
    "here. A payslip link never goes to a chat tool.",
  "chHelp.app": "Notices, payslip links and sign-off requests. A reply of 1 " +
    "or 2 works here.",
  "chHelp.sms": "Notices only. SMS takes no sign-off request, because it " +
    "has no reply menu.",
  routing: "Which notice goes where",
  routingHelp: "Each kind goes to one connector. A connector that cannot " +
    "carry a kind is not offered for it.",
  routeTo: "Goes to",
  quiet: "Quiet hours for the company",
  quietHelp: "A notice that falls in these hours is held and sent when the " +
    "window ends. Times are UAE time.",
  quietFrom: "From",
  quietTo: "To",
  save: "Save routing and quiet hours",
  saved: "Saved. Nothing is sent to anyone.",
  send: "Queue a notice",
  sendHelp: "Pick a kind and someone who turned on the connector it goes " +
    "to. The notice is queued in the log. Nothing is sent.",
  kind: "Kind",
  to: "To",
  nobody: "Nobody has turned on this connector yet. Each person does it on " +
    "their own page.",
  viaChannel: "Goes by {channel}.",
  queue: "Queue notice",
  queued: "Queued {ref}. Nothing was sent to anyone.",
  askSign: "Ask for a sign-off",
  askSignHelp: "Pick a leave advance that waits for a sign-off. The request " +
    "goes to the person whose turn it is. Only that person can answer it, " +
    "with 1 or 2.",
  request: "Leave advance",
  noWaiting: "No leave advance is waiting for a sign-off.",
  nextSigner: "Next to sign: {name}, {seat}.",
  notOn: "This person has not turned on {channel} yet, so the request " +
    "cannot go.",
  askSend: "Send sign-off request",
  askSent: "Sign-off request for {ref} queued. Nothing was sent to anyone.",
  reminderSend: "Send sign-off reminder",
  reminderSent: "Sign-off reminder for {ref} queued. Nothing was sent to " +
    "anyone.",
  openLog: "Open the delivery log",
  logTitle: "Notice delivery log",
  logLede: "Every notice, its connector and its kind, and where it stands. " +
    "A held notice says when it is due.",
  whyFigures: "Why these figures: each notice counts once, by its last state " +
    "in this log. Queued means no status has been read yet. Held means " +
    "quiet hours.",
  summary: "Queued {q}, held {h}, delivered {d}, failed {f}.",
  read: "Read statuses",
  readDone: "Statuses read: {n} notices settled.",
  none: "No notices yet.",
  "col.when": "When",
  "col.who": "Who",
  "col.channel": "Connector",
  "col.kind": "Kind",
  "col.ref": "Reference",
  "col.to": "To (last four)",
  "col.state": "State",
  "col.reason": "Reason",
  "st.queued": "Queued",
  "st.held": "Held",
  "st.delivered": "Delivered",
  "st.failed": "Failed",
  heldUntil: "Held until {when}",
  rUnreachable: "The demo could not reach this number.",
  why: "Why",
  whyQueued: "Queued: no status has been read yet. Read statuses to settle it.",
  whyHeld: "Held: this falls in quiet hours. It is sent when the window ends.",
  whyDelivered: "Delivered: the Demo connector accepted it. Nothing reached " +
    "anyone.",
  whyFailed: "Failed: the Demo connector could not reach this number.",
  whyLink: "The payslip link opens in the app after sign-in. It holds no " +
    "amount.",
  openTitle: "Sign-off requests waiting for a reply",
  openHelp: "Each reply goes through the same chain rules as the on-screen " +
    "step.",
  openLine: "{ref}, sent to {name}",
  noOpen: "No sign-off request is waiting for a reply.",
  reply1: "Reply 1 (sign off)",
  reply2: "Reply 2 (decline)",
  replyTaken: "Reply taken. The chain moved one step.",
  repliesTitle: "Replies",
  repliesHelp: "A reply of 1 or 2 to a sign-off request. The chain takes it, " +
    "or refuses it with a reason.",
  noReplies: "No replies yet.",
  taken: "Taken by the chain",
  consents: "Who turned on what",
  consentsHelp: "Each person, on each connector. HR cannot change this.",
  noConsents: "Nobody has turned a connector on yet.",
  "cs.none": "Not started",
  "cs.pending": "Waiting for confirmation",
  "cs.on": "On",
  "cs.off": "Off",
  done: "Notices on {connector} are on.",
  offDone: "Notices on {connector} are off.",
  mTitle: "Chat and message notices",
  mLede: "Get notices and sign-off requests on a chat tool, a messaging app " +
    "or SMS. Only you can turn a connector on for your own address, and you " +
    "can turn it off at any time.",
  mOnlyYou: "Only you can turn a connector on or off. HR cannot.",
  mOn: "On since {when}",
  mPending: "Waiting for your confirmation.",
  mOff: "Off.",
  mNone: "Not turned on.",
  mAddrChat: "Your chat id",
  mAddrPhone: "Your demo phone number",
  mHelpChat: "A demo chat id, such as CH-0001.",
  mHelpPhone: "A demo number, such as +971 50 000 0001.",
  mAgree: "I want notices on this connector, and I can turn it off at any " +
    "time.",
  mTurnOn: "Turn on",
  mTurnOff: "Turn off",
  mConfirm: "Confirm",
  mConfirmTitle: "Confirm it is your address",
  mConfirmHelp: "Type the last four characters of your address to confirm.",
  mLast4: "Last four characters",
  mQuiet: "Your quiet hours",
  mQuietHelp: "Notices that fall in your hours are held until they end. Use " +
    "company hours to keep the company's.",
  mUseCompany: "Use company hours",
  mOwnHours: "Use my own hours",
  saveQuiet: "Save quiet hours",
  quietSaved: "Quiet hours saved.",
  mReplyTitle: "Replying to a sign-off request",
  mReplyHelp: "A sign-off request reaches you on the connector you turned " +
    "on. Your reply goes through the same chain rules as the on-screen step.",
  mMenu: "1 = sign off, 2 = decline",
  "seat.hr": "HR",
  "seat.finance": "Finance",
  "seat.gm": "General manager",
  "k.payslip-ready": "Payslip ready",
  "k.pay-paid": "Salaries sent for payment",
  "k.leave-booked": "Leave booked",
  "k.leave-declined": "Leave declined",
  "k.decision-request": "Decision request",
  "k.leave-reminder": "Leave reminder",
  "k.signoff-request": "Sign-off request",
  "k.signoff-reminder": "Sign-off reminder",
  "k.test-notice": "Test notice",
  "why.NC_OFF": "Chat and messaging notices are off for the company.",
  "why.NC_NOT_YOURS": "Only the person can do this for their own address.",
  "why.NC_CHANNEL_REFUSED": "That connector cannot carry this kind of notice.",
  "why.NC_NOT_ROUTED": "This kind goes to another connector.",
  "why.NC_ADDRESS_FORMAT": "The address is not in the right form for this " +
    "connector.",
  "why.NC_ADDRESS_NOT_DEMO": "Only demo numbers are accepted here.",
  "why.NC_ALREADY_ON": "This connector is already on or waiting for " +
    "confirmation.",
  "why.NC_NOT_PENDING": "There is nothing to confirm.",
  "why.NC_NOT_OPTED_IN": "This person has not turned on this connector.",
  "why.NC_CONFIRM_MISMATCH": "The last four characters do not match the " +
    "address.",
  "why.NC_CONSENT_VERSION": "The consent text has changed. Start again.",
  "why.NC_SEQ": "The notice could not be numbered.",
  "why.NC_PARAM_UNKNOWN": "A detail does not belong to this kind of notice.",
  "why.NC_PARAM_MISSING": "A detail for this notice is missing.",
  "why.NC_PARAM_EMPTY": "A detail for this notice is empty.",
  "why.NC_BODY_AMOUNT": "A notice never carries an amount. Nothing was sent.",
  "why.NC_REPLY_UNKNOWN": "Only 1 (sign off) or 2 (decline) is read as a " +
    "reply.",
  "why.NC_NO_REQUEST": "There is no sign-off request waiting for this person.",
  "why.NC_NOT_WAITING": "This request is no longer waiting for a sign-off.",
  "why.NC_NOT_NEXT": "It is not this person's turn to sign off. Nothing " +
    "changed.",
  "why.NC_WRONG_SEAT": "This person does not hold the seat for this step.",
  "why.NC_SAME_PERSON": "Someone who already signed this request cannot sign " +
    "it again.",
  "why.NC_OWN_REQUEST": "A person cannot sign off their own request.",
  "why.NC_NOT_RECIPIENT": "This notice is not for this person.",
  "why.NC_ROLE": "Only HR and the General manager can do this.",
  "why.NC_QUIET_FORMAT": "Quiet hours need a start and an end time, and they " +
    "cannot be the same.",
  "why.NC_NOTHING_DUE": "Nothing is due to be read yet.",
} satisfies EnNamespace;

declare module "../types" {
  interface EnCatalogParts { noticeChannels: typeof noticeChannels }
}
