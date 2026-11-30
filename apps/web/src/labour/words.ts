import type { MessageKey, T } from "../i18n/t";
import type { PaperState } from "./model";

const STATE_KEY: Record<PaperState, MessageKey> = {
  expired: "swRecon.labStateEnded", ending: "swRecon.labStateEnding",
  valid: "swRecon.labStateInDate",
};

/** The paper state as a word, in the viewer's language. */
export const paperWord = (st: PaperState, t: T): string =>
  t(STATE_KEY[st]);

/** "1 paper ended or ending" or "3 papers ended or ending". */
export const papersEndedWord = (n: number, t: T): string =>
  t("swRecon.labPapersEnded", { count: n });

/** The end date in words: "Ended 9 days ago", "Ends in 12 days". */
export function daysWordT(daysLeft: number, t: T): string {
  return daysLeft < 0 ? t("swRecon.labEndedAgo", { count: -daysLeft })
    : daysLeft === 0 ? t("swRecon.labEndsToday")
      : t("swRecon.labEndsIn", { count: daysLeft });
}
