import { useState } from "react";
import { nextChatId } from "../demo/messages-state";
import { hrefOf, navigate } from "../demo/route";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { Avatar } from "../ui/Avatar";
import { buttonClass } from "../ui/Button";
import { Icon } from "../ui/Icon";
import { directoryFor, inScope, matchesEntry, type Scope }
  from "../entities/directory";
import { nameOf } from "./cross";
import { directWith, meOf } from "./model";
import { PRESENCE_KEY } from "./words";
import m from "./messages.module.css";

const SCOPE_KEY = { all: "swW3A.msgScopeAll",
  mine: "swW3A.msgScopeMine", other: "swW3A.msgScopeOther" } as const;

/**
 * New message: search the company by name, role, department or grade;
 * pick one person for a direct chat or several for a small group.
 * "In", "Out" or "On leave" comes from today's attendance; no word
 * where there is no record.
 */
export function NewMessage() {
  const { t } = useLocale();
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
          <span>{t("swRecon.msgTitle")}</span>
        </a>
        <div className={m.who}>
          <h2 className={m.threadTitle}>{t("swRecon.msgNew")}</h2>
          <p className={m.muted}>{t("swRecon.msgNewLede")}</p>
        </div>
      </header>
      <label className={m.searchBox}>
        <Icon name="search" />
        <span className="visually-hidden">{t("swRecon.msgFind")}</span>
        <input type="search" value={q} autoFocus
          placeholder={t("swRecon.msgFindHint")}
          onChange={(e) => setQ(e.target.value)} />
      </label>
      {across.length > 0 && (
        <div className={m.filter} role="group"
          aria-label={t("swW3A.msgShowOnly")}>
          {(["all", "mine", "other"] as const).map((k) => (
            <button key={k} type="button" aria-pressed={scope === k}
              onClick={() => setScope(k)}>{t(SCOPE_KEY[k])}</button>
          ))}
        </div>
      )}
      <div className={m.scroller}>
        <ul className={m.rows} aria-label={t("swRecon.msgPeople")}>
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
                  <Avatar id={x.id} name={x.name.en} size={32} />
                  <span className={m.rowMain}>
                    <span className={m.rowTop}>
                      <span className={m.rowTitle}>{x.name.en}</span>
                      <span className={m.grade}>
                        {t("swRecon.msgGrade", { grade: x.grade })}</span>
                    </span>
                    <span className={m.preview}>
                      {`${x.role.en} · ${x.department.en}` +
                        (has ? ` · ${t("swRecon.msgHaveChat")}` : "")}</span>
                  </span>
                  <span className={m.presence} data-presence={pres ?? ""}>
                    {left ? t("swRecon.msgLeft") : pres === null ? ""
                      : t(PRESENCE_KEY[pres])}</span>
                </label>
              </li>
            );
          })}
          {group.map((e) => (
            <li key={e.id}>
              <label className={m.pick}>
                <input type="checkbox" checked={picked.includes(e.id)}
                  onChange={() => toggle(e.id)} />
                <Avatar id={e.id} name={e.name.en} size={32} />
                <span className={m.rowMain}>
                  <span className={m.rowTop}>
                    <span className={m.rowTitle}>{e.name.en}</span>
                    <span className={m.entity}>{e.entityName.en}</span>
                  </span>
                  <span className={m.preview}>{e.job.en +
                    (directWith(data, state, e.id) !== null
                      ? ` · ${t("swRecon.msgHaveChat")}` : "")}</span>
                </span>
              </label>
            </li>
          ))}
        </ul>
        {total === 0 && (
          <p className={m.muted} role="status">
            {t("swRecon.msgNoOne")}</p>
        )}
      </div>
      <div className={m.pickFoot}>
        <span className={m.muted} role="status">{picked.length === 0
          ? t("swRecon.msgNonePicked") : picked.map((x) =>
            nameOf(data, x)).join(", ")}</span>
        <button type="button" className={buttonClass("primary")}
          disabled={picked.length === 0} onClick={start}>
          {picked.length > 1 ? t("swRecon.msgStartGroup")
            : t("swRecon.msgOpenChat")}</button>
      </div>
    </div>
  );
}
