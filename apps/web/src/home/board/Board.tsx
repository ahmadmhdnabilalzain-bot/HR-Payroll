import type { MouseEvent } from "react";
import { useMaskText } from "../../ui/mask";
import { useFirstReveal } from "../../ui/firstReveal";
import type { Chip, HrHandling, Tile } from "./tiles";
import { B, STATUS_WORD } from "./words";
import s from "./Board.module.css";

/**
 * The priority board on Home: a "Needs you today" strip of count chips,
 * then one tile per daily job in priority order (overdue and expired
 * first). Each tile: its status as a word and a shape (never colour
 * alone), the count, the single worst item named (it opens that item),
 * and a link to the filtered list. Read-only: every action happens on
 * the screen it opens. Amounts in any line follow "Hide amounts".
 */
export function Board(p: { id: string; title?: string; tiles: Tile[];
  chips?: Chip[]; handling?: HrHandling | null }) {
  const mask = useMaskText();
  const first = useFirstReveal(`board-${p.id}`);
  const head = `${p.id}-title`;
  return (
    <section className={s.board} aria-labelledby={head}
      data-first={first}>
      <header className={s.head}>
        <h2 id={head} className={s.title}>{p.title ?? B.boardTitle}</h2>
        <p className={s.lede}>{B.boardLede}</p>
      </header>
      {p.chips !== undefined && <Chips chips={p.chips} />}
      {p.handling != null && p.handling.count > 0 && (
        <p className={s.handling}>
          {p.handling.href === null ? p.handling.text : (
            <a href={p.handling.href}>{p.handling.text}</a>
          )}
        </p>
      )}
      <ul className={s.grid} aria-label={p.title ?? B.boardTitle}>
        {p.tiles.map((t, i) => (
          <li key={t.id} className={s.cell}
            style={{ "--i": Math.min(i, 8) } as object}>
            <TileCard tile={t} mask={mask} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function Chips(p: { chips: Chip[] }) {
  return (
    <div className={s.chips} role="group" aria-label={B.needsToday}>
      <span className={s.chipsLabel}>{B.needsToday}</span>
      {p.chips.length === 0 ? (
        <span className={s.chipsNone}>{B.needsNone}</span>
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

function TileCard(p: { tile: Tile; mask: (t: string) => string }) {
  const t = p.tile;
  const main = t.href ?? (t.anchor === undefined ? null : `#/home`);
  const onMain = t.anchor === undefined ? undefined : toAnchor(t.anchor);
  return (
    <article className={s.tile} data-status={t.status}
      aria-labelledby={`tile-${t.id}`}>
      <div className={s.top}>
        <h3 id={`tile-${t.id}`} className={s.name}>
          {main === null ? t.title : (
            <a href={main} onClick={onMain}>{t.title}</a>
          )}
        </h3>
        <span className={s.status} data-status={t.status}>
          <span className={s.shape} aria-hidden="true" />
          {STATUS_WORD[t.status]}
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
          aria-label={`${t.link}: ${t.title}`}>
          {t.link}
        </a>
      )}
    </article>
  );
}
