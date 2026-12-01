import type { ReactNode } from "react";
import { Card } from "./Card";
import { IconChip } from "./IconChip";
import {
  ArrowDownRight, ArrowUpRight, Minus, type LucideIcon,
} from "./icons";
import { KitIcon } from "./KitIcon";
import s from "./kit.module.css";
import type { KitHue, KitTone } from "./tone";

/** A change beside a figure: which way it went and what that means. */
export interface StatDelta {
  /** The change in words or figures (use <Money signed/> for money). */
  text: ReactNode;
  dir: "up" | "down" | "flat";
  /** What the change means, not which way it points: a fall in cost
   * is positive. Default neutral. */
  tone?: KitTone | undefined;
}

const ARROW = { up: ArrowUpRight, down: ArrowDownRight, flat: Minus };

/**
 * The change itself: an arrow (the direction) and the words, in the
 * tone's colour. Use it alone beside a figure, or through StatTile.
 */
export function Delta(p: { delta: StatDelta }) {
  return (
    <span className={`${s.delta} ${s.tone}`}
      data-tone={p.delta.tone ?? "neutral"}>
      <KitIcon icon={ARROW[p.delta.dir]} size={14} />
      <span>{p.delta.text}</span>
    </span>
  );
}

/** The parts every headline figure has, interactive or flat. */
interface StatTileBase {
  label: ReactNode;
  value: ReactNode;
  delta?: StatDelta | undefined;
  sub?: ReactNode | undefined;
  spark?: ReactNode | undefined;
  icon?: LucideIcon | undefined;
  tone?: KitTone | undefined;
  hue?: KitHue | undefined;
  rise?: number | undefined;
  className?: string | undefined;
  /** Names the tile's container for assistive technology. */
  ariaLabel?: string | undefined;
  labelledBy?: string | undefined;
}

/** The interactive tile: a link when `href` is set, else a plain card. */
export interface LinkStatTile extends StatTileBase {
  flat?: false | undefined;
  /** Makes the tile one link to where the figure is made. */
  href?: string | undefined;
}

/**
 * The flat tile: a figure that only informs. A hairline and no shadow,
 * no hover or press styling, not focusable, no link or button role.
 * Label and value are a definition list (dt, dd) and the card is
 * `informational`, so the dead-click check skips it. It takes no href.
 */
export interface FlatStatTile extends StatTileBase {
  flat: true;
  href?: undefined;
  /** On by default for a flat tile; pass false only with a reason. */
  informational?: boolean | undefined;
}

export type StatTileProps = LinkStatTile | FlatStatTile;

/**
 * A headline figure on a card (Visual v2): a label, the big figure
 * (pass <Money/> for an amount so Hide amounts masks it, or a
 * formatted count), an optional change with its arrow, a line of
 * context, a sparkline and an icon chip. `href` makes the tile a
 * link to where the figure is made. `flat` makes a non-interactive
 * tile for a figure that only informs (see FlatStatTile).
 */
export function StatTile(p: StatTileProps) {
  if (p.flat === true) return <FlatTile {...p} />;
  const body = (
    <div className={s.stat}>
      <span className={s.statLabel}>{p.label}</span>
      {p.icon !== undefined && (
        <IconChip icon={p.icon} tone={p.tone ?? "accent"}
          {...(p.hue !== undefined ? { hue: p.hue } : {})}
          className={s.statIcon} />
      )}
      <span className={s.statValue}>{p.value}</span>
      {p.spark !== undefined && p.icon === undefined && (
        <span className={s.statSpark}>{p.spark}</span>
      )}
      {(p.delta !== undefined || p.sub !== undefined) && (
        <span className={s.statFoot}>
          {p.delta !== undefined && <Delta delta={p.delta} />}
          {p.sub !== undefined && <span>{p.sub}</span>}
        </span>
      )}
    </div>
  );
  return (
    <Card pad="md" {...(p.href !== undefined ? { href: p.href } : {})}
      {...(p.rise !== undefined ? { rise: p.rise } : {})}
      {...(p.className !== undefined ? { className: p.className } : {})}
      {...(p.ariaLabel !== undefined ? { ariaLabel: p.ariaLabel } : {})}
      {...(p.labelledBy !== undefined ? { labelledBy: p.labelledBy } : {})}>
      {body}
    </Card>
  );
}

/**
 * The flat form. The label is a dt and the figure a dd, in one dl, so
 * a reader hears a term and its value. The icon sits inside the label
 * (decorative), the change and context are further dd lines.
 */
function FlatTile(p: FlatStatTile) {
  const inform = p.informational !== false;
  return (
    <Card variant="flat" pad="md" informational={inform}
      {...(p.rise !== undefined ? { rise: p.rise } : {})}
      {...(p.className !== undefined ? { className: p.className } : {})}
      {...(p.ariaLabel !== undefined ? { ariaLabel: p.ariaLabel } : {})}
      {...(p.labelledBy !== undefined ? { labelledBy: p.labelledBy } : {})}>
      <dl className={`${s.stat} ${s.statFlat}`}>
        <dt className={s.statLabel}>
          {p.icon !== undefined && (
            <IconChip icon={p.icon} tone={p.tone ?? "accent"} size={28}
              {...(p.hue !== undefined ? { hue: p.hue } : {})} />
          )}
          <span>{p.label}</span>
        </dt>
        <dd className={s.statValue}>{p.value}</dd>
        {p.spark !== undefined && p.icon === undefined && (
          <dd className={s.statSpark}>{p.spark}</dd>
        )}
        {(p.delta !== undefined || p.sub !== undefined) && (
          <dd className={s.statFoot}>
            {p.delta !== undefined && <Delta delta={p.delta} />}
            {p.sub !== undefined && <span>{p.sub}</span>}
          </dd>
        )}
      </dl>
    </Card>
  );
}
