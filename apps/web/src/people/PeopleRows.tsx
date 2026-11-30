import { type KeyboardEvent, type RefObject } from "react";
import type { Person } from "../demo/data/people-types";
import { hrefOf } from "../demo/route";
import { useLocale } from "../i18n/LocaleProvider";
import { Avatar } from "../ui/Avatar";
import { GradeChip } from "../ui/GradeChip";
import { RowAct, rowClass } from "../ui/Row";
import { followHref } from "../ui/RowLink";
import s from "./PeopleWorkspace.module.css";

/** Under this width the record pane is hidden: a row opens the full
 * record instead (one page at a time on a phone). */
export const ONE_PANE = "(max-width: 900px)";

/**
 * The people as a listbox of ledger rows (ui/Row): face, name with
 * grade, department, and at the end the person's state, which reveals
 * "Open" with its Enter key on hover, focus or choice. One tab stop
 * (the chosen row); arrows and J/K move the choice, Enter opens the
 * full record, a click chooses.
 */
export function PeopleRows(p: {
  rows: readonly Person[];
  chosen: string | null;
  label: string;
  word(x: Person): string;
  onChoose(id: string): void;
  listRef: RefObject<HTMLUListElement | null>;
}) {
  const { lang, t } = useLocale();
  const key = (e: KeyboardEvent<HTMLButtonElement>, at: number): void => {
    const to = (i: number): void => {
      e.preventDefault();
      const next = p.rows[Math.min(Math.max(i, 0), p.rows.length - 1)];
      if (next === undefined) return;
      p.onChoose(next.id);
      p.listRef.current?.querySelector<HTMLElement>(
        `[data-person="${next.id}"]`)?.focus();
    };
    if (e.key === "ArrowDown") to(at + 1);
    else if (e.key === "ArrowUp") to(at - 1);
    else if (e.key === "Home") to(0);
    else if (e.key === "End") to(p.rows.length - 1);
    else if (e.key === "Enter") {
      e.preventDefault();
      followHref(hrefOf("people", p.rows[at]?.id ?? ""));
    }
  };
  return (
    <ul ref={p.listRef} className={s.rows} role="listbox"
      aria-label={p.label}>
      {p.rows.map((x, i) => {
        const on = p.chosen === x.id;
        const word = p.word(x);
        return (
          <li key={x.id} role="presentation"
            className={`${rowClass} ${s.item}`}>
            <button type="button" className={s.row} role="option"
              data-person={x.id} aria-selected={on} tabIndex={on ? 0 : -1}
              onKeyDown={(e) => key(e, i)}
              onClick={() => {
                if (matchMedia(ONE_PANE).matches) {
                  followHref(hrefOf("people", x.id));
                } else p.onChoose(x.id);
              }}>
              <Avatar id={x.id} name={x.name.en} />
              <span className={s.who}>
                <span className={s.name}>
                  <span className={s.nameText}>{x.name[lang]}</span>
                  <GradeChip id={x.id} /></span>
                <span className={s.dept}>{x.department[lang]}
                  {/* Touch and phones: the state under the name. */}
                  <span className={s.stateLine} aria-hidden="true">
                    {word}</span></span>
              </span>
              <span className="visually-hidden">{word}</span>
            </button>
            {/* Said once, inside the option; Enter is the key way in. */}
            <span className={s.act} aria-hidden="true">
              <RowAct kind={word} keyHint="↵"
                action={<a href={hrefOf("people", x.id)} tabIndex={-1}
                  className={s.open}>{t("people.wsOpenShort")}</a>} />
            </span>
          </li>
        );
      })}
    </ul>
  );
}
