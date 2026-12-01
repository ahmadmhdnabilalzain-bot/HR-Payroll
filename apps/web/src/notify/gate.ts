/**
 * The notices switch (feature "notices", Setup switch, OFF by default).
 * It shows the notices preferences matrix, the digest and the chat
 * lines, and it opens the Demo mailbox page. The company's e-mail
 * settings page (setup.notify-email) is live and is not gated here.
 */
import { featureOn } from "../feature-switch/mirror";

export const noticesOn = (): boolean => featureOn("notices");

/** The pages that need the switch: the Demo mailbox only. */
export const pageNeedsNotices = (page: string): boolean =>
  page === "mailbox";

/** True when a notices page may open, given the switch's state. */
export const noticesPageOpen = (page: string, on: boolean): boolean =>
  !pageNeedsNotices(page) || on;
