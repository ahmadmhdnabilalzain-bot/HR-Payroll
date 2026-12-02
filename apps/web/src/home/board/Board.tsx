import type { MouseEvent } from "react";
import { useMaskText } from "../../ui/mask";
import { useFirstReveal } from "../../ui/firstReveal";
import { useLocale } from "../../i18n/LocaleProvider";
import { hasMessage, type T } from "../../i18n/t";
import type { Chip, HrHandling, Tile } from "./tiles";
import { K, STATUS_KEY } from "./words";
import { Card } from "../../ui/kit";
import s from "./Board.module.css";

/**
 * The priority board on Home: a "Needs you today" strip of count chips,
 * then one tile per daily job in priority order (overdue and expired
 * first). Each tile: its status as a word and a shape (never colour
 * alone), the count, the single worst item named (it opens that item),
 * and a link to the filtered list. Read-only: every action happens on
 * the screen it opens. Amounts in any line follow "Hide amounts".
 * A `title` that is a message key is looked up in the chosen language.
 */
export function Board(p: { id: string; title?: string; tiles: Tile[];
  chips?: Chip[]; handling?: HrHandling | null }) {
  const { t: say } = useLocale();
  const mask = useMaskText();
  const first = useFirstReveal(`board-${p.id}`);
  const head = `${p.id}-title`;
  const title = p.title === undefined ? say(K.boardTitle)
    : hasMessage(p.title) ? say(p.title) : p.title;
  return (
    <section className={s.board} aria-labelledby={head}
      data-first={first}>
      <header className={s.head}>
        <h2 id={head} className={s.title}>{title}</h2>
        <p className={s.lede}>{say(K.boardLede)}</p>
      </header>
      {p.chips !== undefined && <Chips chips={p.chips} say={say} />}
      {p.handling != null && p.handling.count > 0 && (
        <p className={s.handling}>
          {p.handling.href === null ? p.handling.text : (
            <a href={p.handling.href}>{p.handling.text}</a>
          )}
        </p>
      )}
      <ul className={s.grid} aria-label={title}>
        {p.tiles.map((t, i) => (
          <li key={t.id} className={s.cell}
            style={{ "--i": Math.min(i, 8) } as object}>
            <TileCard tile={t} mask={mask} say={say} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function Chips(p: { chips: Chip[]; say: T }) {
  return (
    <div className={s.chips} role="group" aria-label={p.say(K.needsToday)}>
      <span className={s.chipsLabel}>{p.say(K.needsToday)}</span>
      {p.chips.length === 0 ? (
        <span className={s.chipsNone}>{p.say(K.needsNone)}</span>
      ) : (
        <ul className={s.chipList}>
          {p.chips.map((c) => (
            <li key={c.id}>
              {c.href === null && c.anchor === undefined ? (
                <span className={s.chip}>
                  <b>{c.count}</b> {c.label}
                </span>
              ) : (
                <a className={s.chip} href={c.href ?? "#/home"}
                  onClick={c.anchor === undefined ? undefined
                    : toAnchor(c.anchor)}>
                  <b>{c.count}</b> {c.label}
                </a>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Scrolls to an element on Home (the decisions list) and focuses it. */
function toAnchor(id: string) {
  return (e: MouseEvent) => {
    const el = document.getElementById(id);
    if (el === null) return;
    e.preventDefault();
    el.scrollIntoView({ block: "start" });
    el.setAttribute("tabindex", "-1");
    el.focus({ preventScroll: true });
  };
}

function TileCard(p: { tile: Tile; mask: (t: string) => string;
  say: T }) {
  const t = p.tile;
  const main = t.href ?? (t.anchor === undefined ? null : `#/home`);
  const onMain = t.anchor === undefined ? undefined : toAnchor(t.anchor);
  return (
    <article className={s.tile} data-status={t.status}
      aria-labelledby={`tile-${t.id}`}>
      <Card as="div" container pad="none" className={s.face}>
      <div className={s.top}>
        <h3 id={`tile-${t.id}`} className={s.name}>
          {main === null ? t.title : (
            <a href={main} onClick={onMain}>{t.title}</a>
          )}
        </h3>
        <span className={s.status} data-status={t.status}>
          <span className={s.shape} aria-hidden="true" />
          {p.say(STATUS_KEY[t.status])}
        </span>
      </div>
      <p className={s.figure}>
        <span className={s.count}>{t.count}</span>
        <span className={s.unit}>{t.unit}</span>
      </p>
      <p className={s.worst}>
        {t.worstHref != null ? (
          <a href={t.worstHref}>{p.mask(t.worst)}</a>
        ) : p.mask(t.worst)}
      </p>
      {t.facts.length > 0 && (
        <ul className={s.facts}>
          {t.facts.map((f) => <li key={f}>{p.mask(f)}</li>)}
        </ul>
      )}
      {main !== null && t.link !== "" && (
        <a className={s.more} href={main} onClick={onMain}
          aria-label={p.say(K.tileLabel, { link: t.link, title: t.title })}>
          {t.link}
        </a>
      )}
      </Card>
    </article>
  );
}
