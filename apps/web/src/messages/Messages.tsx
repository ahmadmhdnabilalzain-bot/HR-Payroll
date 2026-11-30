import { useEffect, useState, type ReactElement } from "react";
import { hrefOf } from "../demo/route";
import { buttonClass } from "../ui/Button";
import { PageHead } from "../ui/templates";
import tpl from "../ui/templates/templates.module.css";
import { useDemo } from "../demo/state";
import { groupPerson, mayStartAcross } from "../entities/directory";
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
      if (across ? conv === null && !mayStartAcross(state)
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
      <PageHead title="Messages"
        back={{ label: "Home", href: "#/" }}
        state={unread > 0 ? { word: `${String(unread)} unread`,
          tone: "warning" } : { word: "All read", tone: "success" }}
        actions={(
          <a className={buttonClass("primary")}
            href={hrefOf("messages", "new")}>New message</a>
        )} />
    <div className={m.page} data-chat-pane={pane === null ? "closed"
      : "open"}>
      <div className={m.listPane} hidden={phone && pane !== null}>
        <ConversationList active={active} />
      </div>
      <section className={m.pane} aria-label="Conversation"
        hidden={phone && pane === null}>
        {pane ?? <Empty />}
      </section>
    </div>
    </div>
  );
}

function Empty() {
  return (
    <div className={m.empty}>
      <p className={m.emptyTitle}>Pick a conversation</p>
      <p className={m.muted}>Or start one: talk to anyone here instead of
        sending an email.</p>
      <a className={buttonClass("secondary")}
        href={hrefOf("messages", "new")}>New message</a>
    </div>
  );
}

function Missing() {
  return (
    <div className={m.empty}>
      <p className={m.emptyTitle}>This conversation is not here</p>
      <p className={m.muted}>You can only open conversations you are in.</p>
      <a className={m.linkBtn} href={hrefOf("messages")}>All messages</a>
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
