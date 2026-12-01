import type { Lang } from "../i18n/types";
import type { CandMessage } from "./model";
import { candText } from "./words";

/**
 * The one seam for what the portal sends or shows from outside: recruiter
 * messages and join links. The demo connector below returns fictional
 * traffic and writes nothing. Nothing here calls a real service.
 */
export interface CandidateConnector {
  /** Recruiter messages a new link starts with. */
  seedMessages(on: string, lang: Lang): CandMessage[];
  /** The join link for one booked interview. */
  joinLink(interviewId: string): string;
}

/** Demo connector: fictional text, a reserved `.invalid` host. */
export const demoConnector: CandidateConnector = {
  seedMessages: (on, lang) => [
    { id: `m-${on}-1`, on, from: candText("demoFrom", lang),
      text: candText("msgWelcome", lang) },
    { id: `m-${on}-2`, on, from: candText("demoFrom", lang),
      text: candText("msgPapers", lang) },
  ],
  joinLink: (interviewId) => `https://demo.invalid/join/${interviewId}`,
};
