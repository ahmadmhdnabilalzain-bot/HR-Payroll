/**
 * The notices switch (feature "notices", Setup switch, OFF by default).
 * It shows the new C4 blocks on the notices pages: the preferences
 * matrix, the digest and the chat lines. The Demo mailbox page and the
 * company's e-mail settings page are live before this branch and are
 * not gated here.
 */
import { featureOn } from "../feature-switch/mirror";

export const noticesOn = (): boolean => featureOn("notices");

/**
 * A held notice sent inside the daily digest is shown only through the
 * digest mail. Only with the notices switch on can such a row be hidden.
 */
export const digestHidden = (reason: string, on: boolean): boolean =>
  on && reason === "in-digest";
