import type { ReactNode } from "react";
import s from "./Labelled.module.css";

/**
 * A named section around a kit Card. The kit Card takes no aria-label,
 * so the section that carries the name wraps it. `display: contents`
 * keeps the grid and the card exactly where they were.
 */
export function Labelled(p: { label: string; children: ReactNode }) {
  return (
    <section className={s.box} aria-label={p.label}>{p.children}</section>
  );
}
