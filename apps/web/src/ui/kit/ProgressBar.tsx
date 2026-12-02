import s from "./kit.module.css";
import type { KitTone } from "./tone";

/** One part of a bar: its share and what it means. */
export interface ProgressPart {
  id: string;
  value: number;
  tone?: KitTone | undefined;
}

/**
 * A bar of progress (Visual v2): one value against a maximum, or
 * several parts side by side (ready, to check) with a 2 px gap. The
 * bar is a picture; `label` is the sentence a screen reader hears
 * (the same words the page writes under it), so the state never
 * rests on colour or length alone.
 */
export function ProgressBar(p: {
  label: string;
  max: number;
  value?: number | undefined;
  tone?: KitTone | undefined;
  parts?: readonly ProgressPart[] | undefined;
  size?: "sm" | "md" | undefined;
  className?: string | undefined;
}) {
  const max = Math.max(p.max, 0);
  const parts: readonly ProgressPart[] = p.parts ?? [{ id: "value",
    value: p.value ?? 0, ...(p.tone !== undefined ? { tone: p.tone }
      : {}) }];
  const pct = (v: number): string => max === 0 ? "0%"
    : `${Math.min(100, Math.max(0, (v / max) * 100))}%`;
  return (
    <div className={`${s.progress} ${p.className ?? ""}`} role="img"
      aria-label={p.label} data-size={p.size ?? "md"}>
      {parts.filter((x) => x.value > 0).map((x) => (
        <span key={x.id} className={s.seg} data-tone={x.tone ?? "accent"}
          style={{ inlineSize: pct(x.value) }} />
      ))}
    </div>
  );
}
