import type { Fix } from "./types";
import s from "./fix.module.css";

/**
 * The one-tap "Fix to ..." chip. It proposes: the text only changes
 * when the chip is tapped, and what was read is said beside it.
 */
export function FixChip(p: { fix: Fix | null; onFix(text: string): void }) {
  if (p.fix === null) return null;
  const f = p.fix;
  return (
    <span className={s.row}>
      <button type="button" className={s.chip}
        onClick={() => p.onFix(f.text)}>{f.label}</button>
      <span className={s.why}>{f.why}</span>
    </span>
  );
}
