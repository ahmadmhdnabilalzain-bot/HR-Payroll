import type { MessageKind } from "../demo/recruiting-state";
import type { MessageKey, T } from "../i18n/t";
import { theEmployer } from "../tenant/say";

/**
 * Templated messages to a candidate, drafted for a person to review.
 * Nothing is sent from the app: a draft is saved on the candidate's
 * record as "Prepared, not sent", and a person copies it where the
 * employer sends mail. No message names a reason that touches a
 * protected trait.
 */

export const notSent = (): string => "Prepared, not sent. The app " +
  `sends nothing outside itself: copy it into ${theEmployer()}'s own ` +
  "mail.";

/** The same note, translated, for the screens. */
export const notSentText = (t: T): string => t("swRecruiting.wordNotSent",
  { employer: theEmployer() });

export const MESSAGE_KEY: Record<MessageKind, MessageKey> = {
  acknowledge: "swRecruiting.msgAcknowledge",
  invite: "swRecruiting.msgInvite", decline: "swRecruiting.msgDecline",
  offer: "swRecruiting.msgOffer", hold: "swRecruiting.msgHold" };

export const MESSAGE_WORD: Record<MessageKind, string> = {
  acknowledge: "Application received", invite: "Interview invitation",
  decline: "Not taking it forward", offer: "Offer", hold: "Update" };

export interface DraftInput {
  candidate: string;
  title: string;
  bank: string;
  /** "Tuesday 3 November at 10:30", for an invitation. */
  slot?: string;
  /** "7 November", the day the offer stays open. */
  until?: string;
  /** When the next update comes, for a hold. */
  update?: string;
  /** Asked to be kept in the talent pool. */
  pool?: boolean;
}

const first = (n: string): string => n.split(" ")[0] ?? n;

export function draftMessage(kind: MessageKind, p: DraftInput): string {
  const hi = `Dear ${first(p.candidate)},`;
  const sign = `Kind regards,\nRecruiting team, ${p.bank}`;
  switch (kind) {
    case "acknowledge":
      return [hi, `Thank you for applying for the role of ${p.title} at ` +
        `${p.bank}. We have your application and a member of the ` +
        "recruiting team is reading it. We will write to you again after " +
        "the first review.", sign].join("\n\n");
    case "invite":
      return [hi, `We would like to invite you to an interview for the ` +
        `role of ${p.title}${p.slot === undefined ? "" : ` on ${p.slot}`}.` +
        " Please reply to confirm that the time suits you, or tell us " +
        "which days would be better.", sign].join("\n\n");
    case "decline":
      return [hi, `Thank you for the time you gave to the role of ` +
        `${p.title} at ${p.bank}. After careful consideration we will not ` +
        "be taking your application forward for this role.",
      p.pool === true ? "As you asked, we will keep your details in our " +
        "talent pool and write to you if a suitable role opens."
        : "Under our policy we keep your details for a limited time and " +
          "then remove them. You may ask us to remove them sooner.",
      sign].join("\n\n");
    case "hold":
      return [hi, `Your application for ${p.title} is still being ` +
        `considered. ${p.update === undefined ? "We will" :
          `We expect to update you by ${p.update}. We will`} write to ` +
        "you as soon as there is news.", sign].join("\n\n");
    case "offer":
      return [hi, `We are pleased to offer you the role of ${p.title} at ` +
        `${p.bank}. The offer letter has the details${p.until === undefined
          ? "" : ` and stays open until ${p.until}`}. Please read it and ` +
        "tell us your answer.", sign].join("\n\n");
  }
}
