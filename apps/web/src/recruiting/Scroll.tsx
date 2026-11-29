import type { ReactNode } from "react";
import s from "./recruiting.module.css";

/** A table that may be wider than the screen: it scrolls by itself, can
 * be reached with the keyboard and has a name. */
export function Scroll(p: { label: string; children: ReactNode }) {
  return (
    <div className={s.scroll} role="region" aria-label={p.label}
      tabIndex={0}>{p.children}</div>
  );
}
