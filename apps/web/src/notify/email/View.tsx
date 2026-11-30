import type { ViewProps } from "../../kernel/ui";
import { Mailbox } from "./Mailbox";
import { MyEmail } from "./MyEmail";
import { SetupEmail } from "./SetupEmail";

/** `#/notify-email/<page>`: settings, mine, mailbox. */
export function NotifyEmailView(p: ViewProps) {
  const page = p.rest[0] ?? "settings";
  return page === "mine" ? <MyEmail /> : page === "mailbox" ? <Mailbox />
    : <SetupEmail />;
}
