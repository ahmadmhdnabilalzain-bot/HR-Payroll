import type { ReactNode } from "react";
import s from "./EmptyArt.module.css";

/** The drawings EmptyArt knows. */
export type EmptyArtName =
  | "inbox" | "calendar" | "people" | "documents" | "chart" | "search"
  | "done";

/* Each drawing: a soft shape behind (`soft`), the object in grey lines
 * (`line`, `faint`) and one accent detail (`accent`). */
const ART: Record<EmptyArtName, ReactNode> = {
  inbox: (
    <>
      <ellipse className={s.soft} cx="60" cy="56" rx="44" ry="30" />
      <path className={s.line}
        d="M24 52 L34 28 H86 L96 52 V72 Q96 76 92 76 H28 Q24 76 24 72 Z" />
      <path className={s.line}
        d="M24 52 H44 Q46 60 52 60 H68 Q74 60 76 52 H96" />
      <path className={s.faint} d="M44 38 H76 M48 45 H72" />
      <path className={s.accent} d="M60 10 V24 M54 18 L60 24 L66 18" />
    </>
  ),
  calendar: (
    <>
      <ellipse className={s.soft} cx="60" cy="54" rx="42" ry="32" />
      <rect className={s.line} x="28" y="20" width="64" height="58"
        rx="6" />
      <path className={s.line} d="M28 34 H92 M42 14 V26 M78 14 V26" />
      <path className={s.faint}
        d="M40 46 H46 M57 46 H63 M74 46 H80 M40 58 H46 M57 58 H63
          M40 68 H46" />
      <rect className={s.accent} x="72" y="54" width="10" height="10"
        rx="2" />
    </>
  ),
  people: (
    <>
      <ellipse className={s.soft} cx="60" cy="54" rx="46" ry="30" />
      <circle className={s.line} cx="44" cy="44" r="18" />
      <circle className={s.line} cx="76" cy="44" r="18" />
      <path className={s.faint} d="M38 46 H50 M70 46 H82" />
      <path className={s.line} d="M26 82 Q44 66 60 76 Q76 66 94 82" />
      <path className={s.accent} d="M54 22 Q60 16 66 22" />
    </>
  ),
  documents: (
    <>
      <ellipse className={s.soft} cx="60" cy="54" rx="42" ry="32" />
      <rect className={s.faint} x="40" y="14" width="46" height="60"
        rx="4" />
      <path className={s.line}
        d="M34 22 H66 L78 34 V80 Q78 82 76 82 H34 Q32 82 32 80 V24
          Q32 22 34 22 Z" />
      <path className={s.line} d="M66 22 V34 H78" />
      <path className={s.faint} d="M40 46 H70 M40 54 H70 M40 62 H60" />
      <path className={s.accent} d="M40 72 H52" />
    </>
  ),
  chart: (
    <>
      <ellipse className={s.soft} cx="60" cy="54" rx="44" ry="30" />
      <path className={s.line} d="M24 80 H96" />
      <rect className={s.line} x="32" y="58" width="10" height="22"
        rx="2" />
      <rect className={s.line} x="50" y="46" width="10" height="34"
        rx="2" />
      <rect className={s.line} x="68" y="52" width="10" height="28"
        rx="2" />
      <rect className={s.faint} x="86" y="38" width="10" height="42"
        rx="2" />
      <path className={s.accent} d="M30 46 L52 32 L70 38 L94 18" />
    </>
  ),
  search: (
    <>
      <ellipse className={s.soft} cx="56" cy="50" rx="40" ry="32" />
      <circle className={s.line} cx="52" cy="44" r="22" />
      <path className={s.faint} d="M40 40 Q44 30 54 30" />
      <path className={s.accent} d="M68 60 L90 82" />
    </>
  ),
  done: (
    <>
      <ellipse className={s.soft} cx="60" cy="50" rx="42" ry="34" />
      <circle className={s.line} cx="60" cy="48" r="28" />
      <circle className={s.faint} cx="60" cy="48" r="36" />
      <path className={s.accent} d="M47 49 L56 58 L74 39" />
    </>
  ),
};

/**
 * A small original line drawing for an empty state (120 x 96): grey
 * lines, one accent detail and a soft accent shape behind. Purely
 * decorative: hidden from assistive technology, never focusable.
 */
export function EmptyArt(p: {
  name: EmptyArtName;
  className?: string | undefined;
}) {
  return (
    <svg className={`${s.art} ${p.className ?? ""}`} viewBox="0 0 120 96"
      width="120" height="96" aria-hidden="true" focusable="false"
      data-art={p.name}>
      {ART[p.name]}
    </svg>
  );
}
