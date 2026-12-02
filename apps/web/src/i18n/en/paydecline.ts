/** The pay side's decline sheets (pay, payrun, otherpay, loanask,
 * commissions and the desk's bonus draft). Each title names the page's
 * own verb: a decline always asks why first (ui/decline). */
export const paydecline = {
  submit: "Decline",
  declineLabel: "Decline",
  claimTitle: "Why decline {name}'s claim?",
  partTitle: "Why decline {what}?",
  runTitle: "Why decline this pay run?",
  bonusTitle: "Why decline this bonus run?",
  deskBonusTitle: "Why decline this bonus pool draft?",
  commissionTitle: "Why decline this month's commission?",
  agentTitle: "Why decline these agent commissions?",
  fineTitle: "Why decline this fine?",
  correctionTitle: "Why decline this correction?",
  otherTitle: "Why decline this payment?",
  loanTitle: "Why decline this request?",
};

declare module "../types" {
  interface EnCatalogParts { paydecline: typeof paydecline }
}
