import type { LucideIcon } from "./icons";
import { KitIcon } from "./KitIcon";
import s from "./kit.module.css";
import type { KitHue, KitTone } from "./tone";

/**
 * An icon in a tinted rounded square (Visual v2): the mark of an area,
 * an everyday job or a kind of record. `tone` gives it a meaning
 * (accent, or a status); `hue` only tells it apart from its
 * neighbours and wins over `tone`. `solid` is the brand fill, for the
 * one chip that leads. Decorative: the label beside it carries the
 * name.
 */
export function IconChip(p: {
  icon: LucideIcon;
  tone?: KitTone | undefined;
  hue?: KitHue | undefined;
  size?: 28 | 36 | 44 | undefined;
  solid?: boolean | undefined;
  className?: string | undefined;
}) {
  const size = p.size ?? 36;
  return (
    <span className={`${s.chip} ${s.tone} ${p.className ?? ""}`}
      data-tone={p.tone ?? "neutral"} data-hue={p.hue} data-size={size}
      data-solid={p.solid === true ? "" : undefined} aria-hidden="true">
      <KitIcon icon={p.icon} size={size === 28 ? 16 : size === 44 ? 22
        : 18} />
    </span>
  );
}
