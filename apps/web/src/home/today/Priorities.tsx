import type { KeyboardEvent, ReactNode } from "react";
import { formatNumber } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { Avatar } from "../../ui/Avatar";
import type { KitTone } from "../../ui/kit/tone";
import s from "./List.module.css";

/** Rows a priority list shows before its "All N" link. */
export const TOP = 4;

/** One priority: what, for whom, and the verb that acts on it. */
export interface PriorityRow {
  key: string;
  what: string;
  who: string;
  href: string;
  /** The row's verb: "Decide", "Fix", or "Open" for a looker. */
  verb: string;
  /** The key that opens the focused row ("D", "F"); none for Open. */
  hint?: string | undefined;
  /** The person the row is about: a tinted monogram beside it. */
  person?: { id: string; name: string } | undefined;
  /** The status colour of the verb's pill (attention, info, ...). */
  tone?: KitTone | undefined;
}

/** "All N": a link that opens the rest of Home (or another list). */
export interface AllLink {
  label: string;
  href: string;
  onOpen?: (() => void) | undefined;
}

/**
 * A ruled priority column: a title with its count, the top four rows
 * (each a whole-row link ending in its verb and key chip), then an
 * optional note and the source line. With the row focused, its key
 * (D to decide, F to fix) opens it, as Enter does.
 */
export function Priorities(p: { id: string; title: string; count: number;
  rows: readonly PriorityRow[]; all?: AllLink | undefined; empty: string;
  note?: ReactNode; foot?: ReactNode;
  /** A line under the title (the event mode), inside the card header. */
  lead?: ReactNode;
  /** Every row, not the top four (the priorities page). */
  showAll?: boolean }) {
  const { lang } = useLocale();
  return (
    <section className={s.col} aria-labelledby={p.id}>
      <header className={s.head}>
        <h2 id={p.id} className={s.title}>
          {p.title}
          <span className={s.count}>{formatNumber(p.count, lang)}</span>
        </h2>
        {p.all !== undefined && <All all={p.all} />}
        {p.lead}
      </header>
      {p.rows.length === 0 ? <p className={s.empty}>{p.empty}</p> : (
        <ul className={s.rows}>
          {(p.showAll === true ? p.rows : p.rows.slice(0, TOP))
            .map((r) => <Row key={r.key} r={r} />)}
        </ul>
      )}
      {p.note}
      {p.foot}
    </section>
  );
}

function All(p: { all: AllLink }) {
  const { all } = p;
  return (
    <a className={s.all} href={all.href} onClick={all.onOpen === undefined
      ? undefined : (e) => {
        e.preventDefault();
        all.onOpen?.();
      }}>{all.label}</a>
  );
}

function Row(p: { r: PriorityRow }) {
  const { r } = p;
  const onKey = (e: KeyboardEvent<HTMLAnchorElement>): void => {
    if (r.hint === undefined || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key.toLowerCase() !== r.hint.toLowerCase()) return;
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.click();
  };
  return (
    <li className={s.row}>
      <a className={s.rowLink} href={r.href} onKeyDown={onKey}
        aria-keyshortcuts={r.hint}>
        {r.person !== undefined && (
          <Avatar id={r.person.id} name={r.person.name} size={32}
            className={s.avatar} />
        )}
        <span className={s.main}>
          <span className={s.what}>{r.what}</span>
          <span className={s.who}>{r.who}</span>
        </span>
        <span className={s.act}>
          <span className={s.verb} data-tone={r.tone ?? "neutral"}>
            {r.verb}
          </span>
          {r.hint !== undefined && (
            <span className={s.kbd} aria-hidden="true">{r.hint}</span>
          )}
        </span>
      </a>
    </li>
  );
}
