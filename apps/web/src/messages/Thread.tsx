import { StartCall } from "../absence/StartCall";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties }
  from "react";
import type { ChatMessage, Conversation } from "../demo/data/messages-types";
import { nextChatId } from "../demo/messages-state";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { Avatar } from "../ui/Avatar";
import { Icon } from "../ui/Icon";
import { useMaskText } from "../ui/mask";
import { Announcement } from "./Announcement";
import { Bubble } from "./Bubble";
import { Composer, type Draft } from "./Composer";
import { convTag, entityTag, firstNameOf, groupJob, nameOf }
  from "./cross";
import { meOf, messagesIn, PRESENCE_WORD, titleOf } from "./model";
import m from "./messages.module.css";

/**
 * One conversation: who it is with, the messages by day, and the
 * composer. `draftWith`: a direct chat not started yet; it is made
 * when the first message goes. Opening a thread reads it.
 */
export function Thread(p: { conv: Conversation | null;
  draftWith: string | null }) {
  const { data, state, dispatch } = useDemo();
  const mask = useMaskText();
  const me = meOf(data, state);
  const conv = p.conv;
  const msgs = conv === null ? [] : messagesIn(data, state, conv.id);
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  // Messages here when the thread opened do not rise in; new ones do.
  const seen = useRef(new Set(msgs.map((x) => x.id)));
  const lastId = msgs.at(-1)?.id ?? null;
  useEffect(() => {
    if (conv === null || lastId === null) return;
    dispatch({ type: "chat-read", by: me, conversationId: conv.id,
      messageId: lastId });
  }, [conv, lastId, me, dispatch]);
  useLayoutEffect(() => {
    const el = scroller.current;
    if (el !== null) el.scrollTop = el.scrollHeight;
  }, [lastId]);
  useKeyboardHeight(root);
  const send = (draft: Draft): void => {
    let id = conv?.id ?? null;
    let n = state;
    if (id === null && p.draftWith !== null) {
      id = nextChatId(state, "c");
      dispatch({ type: "chat-start", conv: { id, kind: "direct",
        title: null, memberIds: [me, p.draftWith],
        posterIds: [me, p.draftWith], pinned: false } });
      n = { ...state, nextChat: state.nextChat + 1 };
    }
    if (id === null) return;
    dispatch({ type: "chat-send", message: { id: nextChatId(n, "m"),
      conversationId: id, fromId: me, at: data.messages.now,
      text: draft.text, files: draft.files, refs: draft.refs,
      replyToId: replyTo?.id ?? null, audience: draft.audience,
      poll: null, pinned: false } });
    setReplyTo(null);
  };
  const other = conv === null ? p.draftWith : conv.kind === "direct"
    ? conv.memberIds.find((x) => x !== me) ?? null : null;
  const person = other === null ? null : data.people.person(other);
  const title = conv === null ? other === null ? "" : nameOf(data, other)
    : titleOf(data, state, conv);
  const presence = other === null ? null : data.messages.presence(other);
  const across = other === null ? null : groupJob(other);
  const tag = other !== null ? entityTag(data, state, other)
    : conv === null ? null : convTag(data, state, conv, me);
  const sub = across !== null ? across
    : person !== null ? [person.role.en, person.department.en,
      presence === null ? null : PRESENCE_WORD[presence]]
      .filter((x) => x !== null).join(" · ")
    : conv?.kind === "announcements" ? "From HR and the general manager"
      : `${String(conv?.memberIds.length ?? 0)} people: ` +
        (conv?.memberIds.filter((x) => x !== me).map((x) =>
          firstNameOf(data, x)).join(", ") ?? "");
  const canPost = conv === null || conv.posterIds.includes(me);
  const days = groupByDay(msgs, data.messages.dayText);
  const byId = new Map(msgs.map((x) => [x.id, x]));
  return (
    <div className={m.thread} ref={root} data-chat-thread="">
      <header className={m.threadHead}>
        <a className={m.back} href={hrefOf("messages")}>
          <Icon name="chevronEnd" size={18} />
          <span>Messages</span>
        </a>
        {other !== null ? (
          <Avatar id={other} name={title} size="md" />
        ) : (
          <span className={m.glyph} aria-hidden="true">
            <Icon name={conv?.kind === "announcements" ? "bell"
              : conv?.kind === "team" ? "users" : "chat"} size={20} />
          </span>
        )}
        <div className={m.who}>
          <h2 className={m.threadTitle}>
            {person !== null && other !== null ? (
              <a href={hrefOf("people", other)}>{title}</a>
            ) : title}
            {person !== null && (
              <span className={m.grade}>Grade {person.grade}</span>
            )}
            {tag !== null && <span className={m.entity}>{tag}</span>}
          </h2>
          <p className={m.muted}>{sub}</p>
        </div>
        {other !== null && <StartCall personId={other} />}
      </header>
      <div className={m.scroller} ref={scroller} role="log"
        aria-label={`Messages with ${title}`} aria-live="polite">
        {msgs.length === 0 && (
          <p className={m.start}>{other === null ? "No messages yet."
            : `This is the start of your conversation with ` +
              `${title}. Only the two of you can read it.`}</p>
        )}
        {days.map(([day, list]) => (
          <section key={day} aria-label={day} className={m.day}>
            <p className={m.dayRule}><span>{day}</span></p>
            <ol className={m.msgs}>
              {list.map((x, i) => {
                const fresh = !seen.current.has(x.id);
                const prev = list[i - 1];
                return (
                  <li key={x.id} data-rise={fresh || undefined}
                    style={{ "--rise": fresh ? 1 : 0 } as CSSProperties}>
                    {conv?.kind === "announcements" ? (
                      <Announcement msg={x} mask={mask} />
                    ) : (
                      <Bubble msg={x} conv={conv!} mask={mask}
                        replyOf={x.replyToId === null ? null
                          : byId.get(x.replyToId) ?? null}
                        showName={prev?.fromId !== x.fromId}
                        last={x.id === lastId}
                        onReply={() => setReplyTo(x)} />
                    )}
                  </li>
                );
              })}
            </ol>
          </section>
        ))}
      </div>
      {canPost ? (
        <Composer key={conv?.id ?? "draft"}
          announce={conv?.kind === "announcements"}
          to={title} replyTo={replyTo} mask={mask}
          onCancelReply={() => setReplyTo(null)} onSend={send} />
      ) : (
        <p className={m.readOnly}>Only HR and the general manager post
          announcements. Acknowledge one to say you have read it.</p>
      )}
    </div>
  );
}

function groupByDay(msgs: ChatMessage[], dayText: (at: string) => string)
  : [string, ChatMessage[]][] {
  const out: [string, ChatMessage[]][] = [];
  for (const x of msgs) {
    const day = dayText(x.at);
    const last = out.at(-1);
    if (last !== undefined && last[0] === day) last[1].push(x);
    else out.push([day, [x]]);
  }
  return out;
}

/**
 * Phone keyboards: the visual viewport shrinks while the page does
 * not, so the full-screen thread follows the visual viewport's height
 * and the composer stays above the keys.
 */
function useKeyboardHeight(ref: React.RefObject<HTMLDivElement | null>)
  : void {
  useEffect(() => {
    const vv = typeof visualViewport === "undefined" ? null
      : visualViewport;
    const el = ref.current;
    if (vv === null || el === null) return undefined;
    const set = (): void => el.style.setProperty("--chat-vh",
      `${String(Math.round(vv.height))}px`);
    set();
    vv.addEventListener("resize", set);
    return () => vv.removeEventListener("resize", set);
  }, [ref]);
}
