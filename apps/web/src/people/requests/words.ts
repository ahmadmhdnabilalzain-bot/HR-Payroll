import type {
  AccessStatus,
  ChangeStatus,
  TicketStatus,
  TravelStatus,
} from "./model";
import type { LetterStatus } from "../papers/model";
import type { LetterKind } from "../../demo/data/papers-types";
import type { Tone } from "../papers/words";
import type { MessageKey, T } from "../../i18n/t";

/**
 * The requests screens' own words, as message keys (swRequests and the
 * shared home and swRecon keys). A status says who did what and when and
 * makes no claim about a rule or an outside body. Render with t(key).
 */
export type { Tone };
export { ROLE_WORD } from "../papers/words";

export const CHANGE_STATUS: Record<ChangeStatus, [MessageKey, Tone]> = {
  open: ["swRequests.colWaiting", "warn"],
  proof: ["swRequests.wordProofAsked", "info"],
  done: ["swRequests.wordRecordUpdated", "ok"],
  declined: ["swRequests.wordDeclined", "quiet"],
};

export const TRAVEL_STATUS: Record<TravelStatus, [MessageKey, Tone]> = {
  open: ["swRequests.trSegToBook", "warn"],
  booked: ["swRequests.trBooked", "info"],
  done: ["swRequests.trTravelled", "ok"],
  declined: ["swRequests.wordDeclined", "quiet"],
};

export const TICKET_STATUS: Record<TicketStatus, [MessageKey, Tone]> = {
  open: ["swRequests.hdSegNeedsReply", "warn"],
  waiting: ["swRequests.hdSegWaitingPerson", "info"],
  solved: ["swRequests.hdSolved", "ok"],
};

export const ACCESS_STATUS: Record<AccessStatus, [MessageKey, Tone]> = {
  open: ["swRequests.colWaiting", "warn"],
  granted: ["swRequests.accHistGiven", "ok"],
  declined: ["swRequests.wordDeclined", "quiet"],
};

/**
 * Letter kinds and statuses as message keys, for the requests list
 * (me/requests-model.ts). The papers screens keep LETTER_KIND and
 * LETTER_STATUS in people/papers/words.ts; the wording is the same.
 */
export const LETTER_KIND_KEY: Record<LetterKind, MessageKey> = {
  "salary-certificate": "swRequests.letterSalaryCert",
  noc: "swRequests.letterNoc",
  experience: "swRequests.letterExperience",
  "employment-proof": "swRequests.letterEmploymentProof",
  "bank-letter": "swRequests.letterBank",
  "visa-letter": "swRequests.letterVisa",
  "address-proof": "swRequests.letterAddress",
};

export const LETTER_STATUS_KEY: Record<LetterStatus,
  [MessageKey, Tone]> = {
  draft: ["swRequests.letterDraft", "quiet"],
  pending: ["swRequests.letterForSignature", "warn"],
  issued: ["swRequests.letterIssued", "ok"],
  withdrawn: ["swRequests.letterWithdrawn", "quiet"],
  returned: ["swRequests.letterReturned", "warn"],
  declined: ["swRequests.letterDeclined", "quiet"],
};

/** What a step is called in a history line ("Declined by ..."). */
export const VERB: Record<string, MessageKey> = {
  done: "swRequests.wordRecordUpdated",
  proof: "swRequests.wordProofAsked",
  declined: "swRequests.wordDeclined",
  booked: "swRequests.trBooked",
  granted: "swRequests.accHistGiven",
  solved: "swRequests.vbMarkedSolved",
  open: "swRequests.hdReopened",
};

/** "Today", "1 day", "3 days", in the viewer's language. */
export function waitText(days: number, t: T): string {
  if (days <= 0) return t("home.today");
  return t("swRequests.waitDays", { count: days });
}
