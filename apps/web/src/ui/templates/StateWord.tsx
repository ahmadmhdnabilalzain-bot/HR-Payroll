import type { ReactNode } from "react";
import s from "./PageHeader.module.css";

export type HeaderTone = "neutral" | "warning" | "danger" | "success";

/** What a page says about its own state: one word, never colour alone. */
export interface HeaderState {
  word: string;
  tone?: HeaderTone;
}

/** The mark's shape carries the tone as well as its ink: a hollow
 * circle, a triangle, a square, a tick. Never colour alone. */
function Mark(p: { tone: HeaderTone }) {
  const d: Record<HeaderTone, ReactNode> = {
    neutral: <circle cx="5" cy="5" r="3.5" fill="none" />,
    warning: <path d="M5 1.2 9 8.6H1z" fill="currentColor" />,
    danger: <rect x="1.5" y="1.5" width="7" height="7" fill="currentColor" />,
    success: <path d="m1.5 5.2 2.4 2.4L8.5 2.6" fill="none" />,
  };
  return (
    <svg className={s["mark"]} viewBox="0 0 10 10" aria-hidden="true"
      stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"
      strokeLinecap="round">{d[p.tone]}</svg>
  );
}

/** The head's state word with its mark (24cq): the one place a page
 * says "Draft", "3 waiting" or "Up to date". */
export function StateWord(p: { state: HeaderState }) {
  const tone = p.state.tone ?? "neutral";
  return (
    <span className={s["state"]} data-tone={tone} data-d="state">
      <Mark tone={tone} />
      {p.state.word}
    </span>
  );
}
