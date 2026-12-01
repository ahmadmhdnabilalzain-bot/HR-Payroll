import type { Lang } from "../i18n/types";
import { say } from "./words";

/** The candidate's invitation text with the interview's video link added
 * on its own line. A link not yet made leaves the text as it was. */
export function withVideoLink(text: string, link: string, lang: Lang)
  : string {
  if (link === "") return text;
  return `${text}\n\n${say("inviteLink", lang)} ${link}`;
}
