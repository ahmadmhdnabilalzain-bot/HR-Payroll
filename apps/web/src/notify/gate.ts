/**
 * The notices switch (feature "notices", Setup switch, OFF by default).
 * It shows the new C4 blocks on the notices pages: the preferences
 * matrix, the digest and the chat lines. The Demo mailbox page and the
 * company's e-mail settings page are live before this branch and are
 * not gated here.
 */
import { featureOn } from "../feature-switch/mirror";

export const noticesOn = (): boolean => featureOn("notices");
