/** Notice preferences, channels, digest and mailbox links (demo). */
export const noticesDemo = {
  matrixTitle: "Notices and where they reach you",
  matrixLede: "Choose each kind of notice for the in-app list and for " +
    "e-mail. Required notices always reach both; you cannot switch " +
    "them off.",
  colNotice: "Notice",
  colInApp: "In-app",
  colEmail: "E-mail",
  colChat: "Chat",
  required: "Required",
  chatOff: "Not connected: a chat connector can plug in here",
  demoTag: "Demo",
  digestTitle: "Digest",
  digestLede: "Immediate sends each notice as it happens. A daily digest " +
    "puts your held notices into one e-mail at {time} UAE time.",
  digestImmediate: "Immediate",
  digestDaily: "Daily digest",
  heldRule: "Held mail is sent when quiet hours end. Required notices are " +
    "never held, not even in quiet hours or the digest.",
  requiredNote: "Required notice: you cannot switch this kind off.",
  unsubscribe: "Unsubscribe from this kind by e-mail",
  unsubscribed: "Unsubscribed. You will not get this kind by e-mail.",
  footerOptional: "You get this notice because you chose it by e-mail.",
  openLink: "Open in the app",
  channelsTitle: "Channel status",
  chInApp: "In-app: on for everyone; required notices cannot be turned off.",
  chEmail: "E-mail: on only when the company switch above is on.",
  chChat: "Chat: not connected. Nothing is sent by chat.",
  chDigest: "Daily digest time: {time} (UAE).",
  logChannel: "Channel",
  chAll: "All channels",
  chEmailOnly: "E-mail",
  chChatOnly: "Chat",
  chatEmpty: "Chat is not connected, so no chat notices are logged.",
  mailOff: "The Demo mailbox is not on for your company.",
  chatTrafficLeave: "{name}'s leave request is waiting for a decision.",
  chatTrafficOpen: "Open the app to sign off or decline it.",
  chatTrafficPapers: "{name}'s {paper} expires on {date}. Please send HR " +
    "the renewed copy.",
} as const;

declare module "../types" {
  interface EnCatalogParts { noticesDemo: typeof noticesDemo }
}
