import type { ReactNode } from "react";
import s from "./status.module.css";

export type Tone = "neutral" | "done" | "check" | "bad";

/** Status as a word beside an 8 px dot; the word stays neutral. */
export function Status(p: { tone: Tone; children: ReactNode }) {
  return (
    <span className={s.status}>
      <span className={s.dot} data-tone={p.tone} aria-hidden="true" />
      {p.children}
    </span>
  );
}
