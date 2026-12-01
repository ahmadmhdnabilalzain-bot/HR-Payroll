import type { ReactNode } from "react";
import s from "./kit.module.css";
import type { KitTone } from "./tone";

type Pad = "none" | "sm" | "md" | "lg";

/**
 * A card (Visual v2): a white surface on the tinted canvas, edged by a
 * hairline (flat: no shadow, no gradient; the dark themes use the same
 * hairline).
 * - `variant` "elevated" (the default), "flat" (a hairline only, for a
 *   card inside a card) or "tinted" (a tone's tint and line: a notice,
 *   a record entry).
 * - `tone` picks the tint of a tinted card.
 * - `href` makes the whole card one link; it lifts on hover.
 * - `as` picks the element ("section" with `labelledBy` for a titled
 *   block, "li" inside a list).
 * - `ariaLabel` and `labelledBy` name the card for assistive technology.
 *   They land on the card's root element (the link when `href` is set).
 * - `informational` marks a card that only shows information: nothing
 *   in it is pressable. It sets `data-static`, which the dead-click
 *   check reads as "no control expected". Leave it off for any card
 *   that opens something.
 */
export function Card(p: {
  children: ReactNode;
  variant?: "elevated" | "flat" | "tinted" | undefined;
  tone?: KitTone | undefined;
  pad?: Pad | undefined;
  as?: "div" | "section" | "article" | "li" | undefined;
  href?: string | undefined;
  ariaLabel?: string | undefined;
  labelledBy?: string | undefined;
  /** Information only: no control is expected inside (data-static). */
  informational?: boolean | undefined;
  className?: string | undefined;
  /** The place in a row of cards, for the staggered entrance. */
  rise?: number | undefined }) {
  const cls = [s.card, s.tone, p.rise !== undefined ? s.rise : "",
    p.className ?? ""].join(" ");
  const data = { "data-variant": p.variant ?? "elevated",
    "data-tone": p.tone ?? "neutral", "data-pad": p.pad ?? "md",
    "data-static": p.informational === true ? "" : undefined };
  const style = p.rise === undefined ? undefined
    : { "--i": p.rise } as React.CSSProperties;
  if (p.href !== undefined) {
    return (
      <a className={cls} href={p.href} data-link="" {...data}
        style={style} aria-label={p.ariaLabel}
        aria-labelledby={p.labelledBy}>
        {p.children}
      </a>
    );
  }
  const Tag = p.as ?? "div";
  return (
    <Tag className={cls} {...data} style={style}
      aria-label={p.ariaLabel} aria-labelledby={p.labelledBy}>
      {p.children}
    </Tag>
  );
}
