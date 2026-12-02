import type { LucideIcon } from "./icons";

/**
 * An icon from the kit's set, drawn the one way: 1.75 px stroke,
 * `currentColor`, decorative (hidden from screen readers: the word
 * beside it carries the meaning). `flip` mirrors a directional icon
 * (an arrow, a chevron) in right-to-left.
 */
export function KitIcon(p: { icon: LucideIcon; size?: number | undefined;
  flip?: boolean | undefined }) {
  const I = p.icon;
  return (
    <I size={p.size ?? 16} strokeWidth={1.75} aria-hidden="true"
      focusable="false" absoluteStrokeWidth={false}
      data-dir={p.flip === true ? "" : undefined} />
  );
}
