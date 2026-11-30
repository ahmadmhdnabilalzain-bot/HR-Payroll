import { useState } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { Avatar } from "../ui/Avatar";
import { Icon } from "../ui/Icon";
import { useMaskText } from "../ui/mask";
import { inboxTasks } from "../home/inbox/model";
import { convTag, firstNameOf, nameOf } from "./cross";
import { conversationRows, matchesRow, meOf, timeOf, type ConvRow }
  from "./model";
import { myTickets } from "./items";
import m from "./messages.module.css";

/** The viewer's conversations: Announcements pinned, then the latest;
 * search over names, titles and words; request and task threads. */
export function ConversationList(p: { active: string | null }) {
  const { data, state } = useDemo();
  const mask = useMaskText();
  const [q, setQ] = useState("");
  const rows = conversationRows(data, state)
    .filter((r) => matchesRow(data, state, r, q));
  const tickets = myTickets(data, state).length;
  const tasks = inboxTasks(data, state).filter((t) => !t.done).length;
  return (
    <div className={m.list}>
      <header className={m.listHead}>
        <h1 className={m.title}>Messages</h1>
        <a className={m.newBtn} href={hrefOf("messages", "new")}
          aria-label="New message" title="New message">
          <Icon name="plus" size={20} />
        </a>
      </header>
      <label className={m.searchBox}>
        <Icon name="search" />
        <span className="visually-hidden">Search messages</span>
        <input type="search" value={q} placeholder="Search messages"
          onChange={(e) => setQ(e.target.value)} />
      </label>
      {rows.length === 0 ? (
        <p className={m.muted} role="status">Nothing matches.</p>
      ) : (
        <ul className={m.rows} aria-label="Conversations">
          {rows.map((r) => (
            <li key={r.conv.id}>
              <Row row={r} active={p.active === r.conv.id}
                preview={mask(previewOf(data, state, r))} />
            </li>
          ))}
        </ul>
      )}
      <p className={m.sub}>Threads on your items</p>
      <ul className={m.rows} aria-label="Threads on your items">
        <li>
          <a className={m.row} href={hrefOf("messages", "requests")}
            aria-current={p.active === "requests" ? "page" : undefined}>
            <span className={m.glyph} aria-hidden="true">
              <Icon name="inbox" size={18} /></span>
            <span className={m.rowMain}>
              <span className={m.rowTitle}>Requests</span>
              <span className={m.preview}>{tickets === 1
                ? "1 request thread" : `${String(tickets)} request ` +
                  "threads"}</span>
            </span>
          </a>
        </li>
        <li>
          <a className={m.row} href={hrefOf("messages", "tasks")}
            aria-current={p.active === "tasks" ? "page" : undefined}>
            <span className={m.glyph} aria-hidden="true">
              <Icon name="check" size={18} /></span>
            <span className={m.rowMain}>
              <span className={m.rowTitle}>Tasks</span>
              <span className={m.preview}>{tasks === 1 ? "1 open task"
                : `${String(tasks)} open tasks`}</span>
            </span>
          </a>
        </li>
      </ul>
      <p className={m.privacy}>{data.messages.privacy}</p>
    </div>
  );
}

function previewOf(d: ReturnType<typeof useDemo>["data"],
  s: ReturnType<typeof useDemo>["state"], r: ConvRow): string {
  if (r.last === null) return "No messages yet";
  const mine = r.last.fromId === meOf(d, s);
  const who = mine ? "You: " : r.conv.kind === "direct" ? ""
    : `${firstNameOf(d, r.last.fromId)}: `;
  const text = r.last.poll !== null ? `Poll: ${r.last.text}`
    : r.last.text !== "" ? r.last.text
      : r.last.files[0]?.name ?? "";
  return `${who}${text}`;
}

function Row(p: { row: ConvRow; active: boolean; preview: string }) {
  const { data, state } = useDemo();
  const r = p.row;
  const tag = convTag(data, state, r.conv, meOf(data, state));
  const when = r.last === null ? "" : r.last.at.slice(0, 10) ===
    data.messages.now.slice(0, 10) ? timeOf(r.last.at)
    : data.messages.dayText(r.last.at);
  const name = r.title;
  return (
    <a className={m.row} href={hrefOf("messages", r.conv.id)}
      aria-current={p.active ? "page" : undefined}
      data-unread={r.unread > 0}>
      {r.otherId !== null ? (
        <Avatar id={r.otherId} name={nameOf(data, r.otherId)}
          size="sm" />
      ) : (
        <span className={m.glyph} aria-hidden="true">
          <Icon name={r.conv.kind === "announcements" ? "bell"
            : r.conv.kind === "team" ? "users" : "chat"} size={18} />
        </span>
      )}
      <span className={m.rowMain}>
        <span className={m.rowTop}>
          <span className={m.rowTitle}>{name}</span>
          {tag !== null && <span className={m.entity}>{tag}</span>}
          {r.conv.pinned && (
            <span className={m.pinned}>
              <Icon name="pin" size={14} />
              <span className="visually-hidden">Pinned</span>
            </span>
          )}
          <span className={m.when}>{when}</span>
        </span>
        <span className={m.rowBottom}>
          <span className={m.preview}>{p.preview}</span>
          {r.unread > 0 && (
            <span className={m.badge}>
              {r.unread}
              <span className="visually-hidden"> unread</span>
            </span>
          )}
        </span>
      </span>
    </a>
  );
}
