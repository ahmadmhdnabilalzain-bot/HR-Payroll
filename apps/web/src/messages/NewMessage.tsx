import { useState } from "react";
import { nextChatId } from "../demo/messages-state";
import { hrefOf, navigate } from "../demo/route";
import { useDemo } from "../demo/state";
import { Avatar } from "../ui/Avatar";
import { Icon } from "../ui/Icon";
import { directoryFor, inScope, matchesEntry, type Scope }
  from "../entities/directory";
import { nameOf } from "./cross";
import { directWith, meOf, PRESENCE_WORD } from "./model";
import m from "./messages.module.css";

const SCOPE_WORD = { all: "All", mine: "My entity",
  other: "Other entities" } as const;

/**
 * New message: search the company by name, role, department or grade;
 * pick one person for a direct chat or several for a small group.
 * "In", "Out" or "On leave" comes from today's attendance; no word
 * where there is no record.
 */
export function NewMessage() {
  const { data, state, dispatch } = useDemo();
  const me = meOf(data, state);
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [scope, setScope] = useState<Scope>("all");
  const across = directoryFor(state, data.messages.now.slice(0, 10));
  const people = data.people.people().filter((x) => x.id !== me);
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const mine = people.filter((x) => scope !== "other" && words.every((w) =>
    (`${x.name.en} ${x.role.en} ${x.department.en} ` +
      `grade ${String(x.grade)}`).toLowerCase().includes(w)));
  const group = across.filter((e) => inScope(e, scope) &&
    matchesEntry(e, q));
  const total = mine.length + group.length;
  const toggle = (id: string): void => setPicked(picked.includes(id)
    ? picked.filter((x) => x !== id) : [...picked, id]);
  const start = (): void => {
    const [one] = picked;
    if (one === undefined) return;
    if (picked.length === 1) {
      navigate("messages", "to", one);
      return;
    }
    const id = nextChatId(state, "c");
    const members = [me, ...picked];
    dispatch({ type: "chat-start", conv: { id, kind: "group",
      title: picked.map((x) => nameOf(data, x).split(" ")[0])
        .join(", "), memberIds: members, posterIds: members,
      pinned: false } });
    navigate("messages", id);
  };
  return (
    <div className={m.thread}>
      <header className={m.threadHead}>
        <a className={m.back} href={hrefOf("messages")}>
          <Icon name="chevronEnd" size={18} />
          <span>Messages</span>
        </a>
        <div className={m.who}>
          <h2 className={m.threadTitle}>New message</h2>
          <p className={m.muted}>Pick one person, or several for a group.</p>
        </div>
      </header>
      <label className={m.searchBox}>
        <Icon name="search" />
        <span className="visually-hidden">Find people</span>
        <input type="search" value={q} autoFocus
          placeholder="Name, role, department or grade"
          onChange={(e) => setQ(e.target.value)} />
      </label>
      {across.length > 0 && (
        <div className={m.filter} role="group" aria-label="Show only">
          {(["all", "mine", "other"] as const).map((k) => (
            <button key={k} type="button" aria-pressed={scope === k}
              onClick={() => setScope(k)}>{SCOPE_WORD[k]}</button>
          ))}
        </div>
      )}
      <div className={m.scroller}>
        <ul className={m.rows} aria-label="People">
          {mine.map((x) => {
            const left = x.status === "left";
            const pres = data.messages.presence(x.id);
            const on = picked.includes(x.id);
            const has = directWith(data, state, x.id) !== null;
            return (
              <li key={x.id}>
                <label className={m.pick} data-left={left}>
                  <input type="checkbox" checked={on} disabled={left}
                    onChange={() => toggle(x.id)} />
                  <Avatar id={x.id} name={x.name.en} size="sm" />
                  <span className={m.rowMain}>
                    <span className={m.rowTop}>
                      <span className={m.rowTitle}>{x.name.en}</span>
                      <span className={m.grade}>Grade {x.grade}</span>
                    </span>
                    <span className={m.preview}>
                      {`${x.role.en} · ${x.department.en}` +
                        (has ? " · You have a chat" : "")}</span>
                  </span>
                  <span className={m.presence} data-presence={pres ?? ""}>
                    {left ? "Left" : pres === null ? ""
                      : PRESENCE_WORD[pres]}</span>
                </label>
              </li>
            );
          })}
          {group.map((e) => (
            <li key={e.id}>
              <label className={m.pick}>
                <input type="checkbox" checked={picked.includes(e.id)}
                  onChange={() => toggle(e.id)} />
                <Avatar id={e.id} name={e.name.en} size="sm" />
                <span className={m.rowMain}>
                  <span className={m.rowTop}>
                    <span className={m.rowTitle}>{e.name.en}</span>
                    <span className={m.entity}>{e.entityName.en}</span>
                  </span>
                  <span className={m.preview}>{e.job.en +
                    (directWith(data, state, e.id) !== null
                      ? " · You have a chat" : "")}</span>
                </span>
              </label>
            </li>
          ))}
        </ul>
        {total === 0 && (
          <p className={m.muted} role="status">No one matches.</p>
        )}
      </div>
      <div className={m.pickFoot}>
        <span className={m.muted} role="status">{picked.length === 0
          ? "No one picked yet" : picked.map((x) =>
            nameOf(data, x)).join(", ")}</span>
        <button type="button" className={m.linkBtn}
          disabled={picked.length === 0} onClick={start}>
          {picked.length > 1 ? "Start group" : "Open chat"}</button>
      </div>
    </div>
  );
}
