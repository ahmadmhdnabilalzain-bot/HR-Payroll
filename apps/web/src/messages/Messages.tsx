import { useEffect, useState, type ReactElement } from "react";
import { hrefOf } from "../demo/route";
import { buttonClass } from "../ui/Button";
import { Card } from "../ui/kit";
import { PageHead } from "../ui/templates";
import tpl from "../ui/templates/templates.module.css";
import { useDemo } from "../demo/state";
import { groupPerson, mayReachGroupPerson, mayStartAcross }
  from "../entities/directory";
import { useLocale } from "../i18n/LocaleProvider";
import type { ViewProps } from "../views";
import { ConversationList } from "./ConversationList";
import { ItemThreads } from "./ItemThreads";
import { convFor, directWith, totalUnread } from "./model";
import { NewMessage } from "./NewMessage";
import { Thread } from "./Thread";
import m from "./messages.module.css";

/**
 * `#/messages[/<conversation> | /to/<person> | /new | /requests |
 * /tasks]`: in-app messages. Laptop: the list and the open pane side by
 * side. Phone: the list, or the pane full screen with a back link (the
 * phone bar steps aside while a pane is open). A conversation the
 * viewer is not in does not open: it shows "not found", never content.
 */
export function Messages(p: ViewProps) {
  const { t } = useLocale();
  const { data, state } = useDemo();
  const [head = "", arg = ""] = p.rest;
  const phone = usePhone();
  const pane = ((): ReactElement | null => {
    if (head === "") return null;
    if (head === "new") return <NewMessage />;
    if (head === "requests" || head === "tasks") {
      return <ItemThreads kind={head} />;
    }
    if (head === "to") {
      const conv = directWith(data, state, arg);
      const person = data.people.person(arg);
      const across = groupPerson(arg) !== undefined;
      const reach = mayReachGroupPerson(state, arg,
        data.messages.now.slice(0, 10));
      if (across ? (conv === null && !mayStartAcross(state)) || !reach
        : person === null || (conv === null && person.status === "left")) {
        return <Missing />;
      }
      return <Thread key={conv?.id ?? `to-${arg}`} conv={conv}
        draftWith={conv === null ? arg : null} />;
    }
    const conv = convFor(data, state, head);
    return conv === null ? <Missing />
      : <Thread key={conv.id} conv={conv} draftWith={null} />;
  })();
  const active = head === "to"
    ? directWith(data, state, arg)?.id ?? null : head;
  const unread = totalUnread(data, state);
  return (
    <div className={tpl.page}>
      <PageHead title={t("swRecon.msgTitle")}
        back={{ label: t("swDesk.uiHome"), href: "#/" }}
        state={unread > 0 ? { word: t("swW2F.msgUnreadN",
          { count: String(unread) }), tone: "warning" }
          : { word: t("swW2F.msgAllRead"), tone: "success" }}
        actions={(
          <a className={buttonClass("primary")}
            href={hrefOf("messages", "new")}>{t("swRecon.msgNew")}</a>
        )} />
    <div className={m.page} data-chat-pane={pane === null ? "closed"
      : "open"}>
      <div className={m.listPane} hidden={phone && pane !== null}>
        <Card pad="sm" container className={m.listCard}>
          <ConversationList active={active} />
        </Card>
      </div>
      <div className={m.paneSlot} hidden={phone && pane === null}>
        <Card as="section" pad="none" container className={m.pane}
          ariaLabel={t("swRecon.msgConversation")}>
          {pane ?? <Empty />}
        </Card>
      </div>
    </div>
    </div>
  );
}

function Empty() {
  const { t } = useLocale();
  return (
    <div className={m.empty}>
      <p className={m.emptyTitle}>{t("swRecon.msgPick")}</p>
      <p className={m.muted}>{t("swRecon.msgPickLede")}</p>
      <a className={buttonClass("secondary")}
        href={hrefOf("messages", "new")}>{t("swRecon.msgNew")}</a>
    </div>
  );
}

function Missing() {
  const { t } = useLocale();
  return (
    <div className={m.empty}>
      <p className={m.emptyTitle}>{t("swRecon.msgMissing")}</p>
      <p className={m.muted}>{t("swRecon.msgMissingLede")}</p>
      <a className={buttonClass("primary")} href={hrefOf("messages")}>
        {t("swRecon.msgAll")}</a>
    </div>
  );
}

/** The phone layout (one pane at a time), as the stylesheet's 760 px. */
function usePhone(): boolean {
  const q = "(max-width: 760px)";
  const [on, setOn] = useState(() => typeof matchMedia === "function" &&
    matchMedia(q).matches);
  useEffect(() => {
    if (typeof matchMedia !== "function") return undefined;
    const mq = matchMedia(q);
    const set = (): void => setOn(mq.matches);
    mq.addEventListener("change", set);
    return () => mq.removeEventListener("change", set);
  }, []);
  return on;
}
