import type { ViewProps } from "../../kernel/ui";
import { useLocale } from "../../i18n/LocaleProvider";
import { Empty } from "../../ui/templates";
import { noticesOn, noticesPageOpen } from "../gate";
import { Mailbox } from "./Mailbox";
import { MyEmail } from "./MyEmail";
import { SetupEmail } from "./SetupEmail";

/** `#/notify-email/<page>`: settings, mine, mailbox. */
export function NotifyEmailView(p: ViewProps) {
  const page = p.rest[0] ?? "settings";
  if (!noticesPageOpen(page, noticesOn())) return <Refused />;
  return page === "mine" ? <MyEmail /> : page === "mailbox" ? <Mailbox />
    : <SetupEmail />;
}

/** The notices page a seat asked for while the notices switch is off. */
function Refused() {
  const { t } = useLocale();
  return <Empty compact title={t("noticesDemo.mailOff")} />;
}
