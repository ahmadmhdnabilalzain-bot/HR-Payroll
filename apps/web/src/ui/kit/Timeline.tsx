import type { CSSProperties, ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import s from "./Timeline.module.css";

/** The tones the kit shares: the accent, four statuses and none. */
export type KitTone =
  | "accent" | "positive" | "attention" | "critical" | "info" | "neutral";

/** One dated entry on the rail. */
export interface TimelineItem {
  id: string;
  /** Already formatted by the caller. */
  date: string;
  title: ReactNode;
  body?: ReactNode;
  /** Small trailing text: who, or a status chip. */
  meta?: ReactNode;
  icon: LucideIcon;
  /** Tints the icon node and the card; default "neutral". */
  tone?: KitTone;
  /** Makes the whole card a link (at least 44 px tall). */
  href?: string;
}

/**
 * A dated rail: an ordered list with a 2 px line through round icon
 * nodes, and a tinted card per entry (date over the title, an optional
 * body and trailing meta). The tone tints the node and the card; the
 * words always carry the meaning, never the colour alone. Entries fade
 * and slide in with a short stagger unless motion is reduced. `dense`
 * tightens the gaps for side panels.
 */
export function Timeline(p: {
  label: string;
  items: readonly TimelineItem[];
  dense?: boolean;
}) {
  return (
    <ol className={s.list} aria-label={p.label}
      data-dense={p.dense === true || undefined}>
      {p.items.map((x, i) => {
        const Icon = x.icon;
        const tone = x.tone ?? "neutral";
        const inner = (
          <>
            <span className={s.date}>{x.date}</span>
            <span className={s.head}>
              <span className={s.title}>{x.title}</span>
              {x.meta !== undefined && (
                <span className={s.meta}>{x.meta}</span>
              )}
            </span>
            {x.body !== undefined && (
              <span className={s.body}>{x.body}</span>
            )}
          </>
        );
        return (
          <li key={x.id} className={s.item} data-tone={tone}
            style={{ "--i": Math.min(i, 6) } as CSSProperties}>
            <span className={s.node} aria-hidden="true">
              <Icon size={16} strokeWidth={1.75} aria-hidden="true"
                focusable="false" />
            </span>
            {x.href !== undefined
              ? <a className={s.card} href={x.href}>{inner}</a>
              : <div className={s.card}>{inner}</div>}
          </li>
        );
      })}
    </ol>
  );
}
