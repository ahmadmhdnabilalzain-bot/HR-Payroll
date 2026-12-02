import type { ReactNode } from "react";
import s from "./kit.module.css";

/**
 * The head of a section or a card (Visual v2): the title, an optional
 * count in a quiet pill, a line of context and one trailing action (a
 * link such as "All 8"). `id` lets the section point at its title
 * (aria-labelledby).
 */
export function SectionHeader(p: {
  title: ReactNode;
  id?: string | undefined;
  level?: 2 | 3 | undefined;
  count?: ReactNode | undefined;
  sub?: ReactNode | undefined;
  action?: ReactNode | undefined;
  className?: string | undefined;
}) {
  const H = p.level === 3 ? "h3" : "h2";
  return (
    <div className={`${s.section} ${p.className ?? ""}`}>
      <H id={p.id} className={s.sectionTitle}>{p.title}</H>
      {p.count !== undefined && (
        <span className={s.sectionCount}>{p.count}</span>
      )}
      {p.sub !== undefined && (
        <span className={s.sectionSub}>{p.sub}</span>
      )}
      {p.action !== undefined && (
        <span className={s.sectionAction}>{p.action}</span>
      )}
    </div>
  );
}
