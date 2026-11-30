import type { ReactNode } from "react";
import s from "./Card.module.css";

type Variant = "section" | "panel" | "tile";

/**
 * The one card (UX review, design system). Three looks only:
 * `section` (no box, a 2 px ink rule, a 17 px heading), `panel`
 * (white, hairline, 12 px radius, 24 px padding) and `tile` (a KPI:
 * label, one figure, one fact; the whole tile is the link when it has
 * an `href`). Modules never write their own `.card` rule.
 */
export function Card(p: { variant?: Variant; heading?: string;
  children?: ReactNode; className?: string }) {
  const v = p.variant ?? "panel";
  return (
    <section className={`${s["card"]} ${s[v]} ${p.className ?? ""}`}>
      {p.heading !== undefined && <h2 className={s["heading"]}>
        {p.heading}</h2>}
      {p.children}
    </section>
  );
}

/**
 * A KPI tile: label (13 muted), the figure (28/600, tabular; pass a
 * `<Money>` or text), one fact line. With `href` the whole tile is
 * the link, so there is no underlined title and no dead click.
 */
export function Tile(p: { label: ReactNode; figure: ReactNode;
  fact?: ReactNode; href?: string }) {
  const body = (
    <>
      <span className={s["label"]}>{p.label}</span>
      <span className={s["figure"]}>{p.figure}</span>
      {p.fact !== undefined && <span className={s["fact"]}>{p.fact}</span>}
    </>
  );
  return p.href === undefined
    ? <div className={`${s["card"]} ${s["tile"]}`}>{body}</div>
    : <a className={`${s["card"]} ${s["tile"]}`} href={p.href}>{body}</a>;
}

/** Equal columns (2 to 4) for tiles; one column on a phone. */
export function Tiles(p: { cols?: 2 | 3 | 4; children: ReactNode }) {
  return (
    <div className={s["tiles"]}
      style={{ "--cols": p.cols ?? 3 } as React.CSSProperties}>
      {p.children}
    </div>
  );
}
