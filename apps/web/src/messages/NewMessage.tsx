import { useState } from "react";
import { nextChatId } from "../demo/messages-state";
import { hrefOf, navigate } from "../demo/route";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { Avatar } from "../ui/Avatar";
import { Icon } from "../ui/Icon";
import { directWith, meOf } from "./model";
import { PRESENCE_KEY } from "./words";
import m from "./messages.module.css";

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
  const people = data.people.people().filter((x) => x.id !== me);
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const shown = people.filter((x) => {
    const hay = (`${x.name.en} ${x.role.en} ${x.department.en} ` +
      `grade ${String(x.grade)}`).toLowerCase();
    return words.every((w) => hay.includes(w));
  });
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
      title: picked.map((x) => data.employee(x).name.en.split(" ")[0])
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
      <div className={m.scroller}>
        <ul className={m.rows} aria-label={t("swRecon.msgPeople")}>
          {shown.map((x) => {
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
        </ul>
        {shown.length === 0 && (
          <p className={m.muted} role="status">
            {t("swRecon.msgNoOne")}</p>
        )}
      </div>
      <div className={m.pickFoot}>
        <span className={m.muted} role="status">{picked.length === 0
          ? t("swRecon.msgNonePicked") : picked.map((x) =>
            data.employee(x).name.en).join(", ")}</span>
        <button type="button" className={m.linkBtn}
          disabled={picked.length === 0} onClick={start}>
          {picked.length > 1 ? t("swRecon.msgStartGroup")
            : t("swRecon.msgOpenChat")}</button>
      </div>
    </div>
  );
}
