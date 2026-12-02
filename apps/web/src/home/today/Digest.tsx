import type { ReactNode } from "react";
import { Card } from "../../ui/kit/Card";
import { SectionHeader } from "../../ui/kit/SectionHeader";
import s from "./List.module.css";

/** One dated line of the digest. */
export interface DigestLine {
  key: string;
  /** ISO day, for the order; the reader sees `when` and `sub`. */
  on: string;
  when: string;
  sub?: string;
  text: string;
  href: string;
}

/**
 * The Today digest (design D, instead of a feed): a short list of
 * dated lines, a date and one sentence each, in date order, each line
 * opening what it speaks of. No cards, no avatars, no unread state.
 */
export function Digest(p: { id: string; title: string;
  lines: readonly DigestLine[]; foot?: ReactNode }) {
  const lines = [...p.lines].sort((a, b) => a.on.localeCompare(b.on));
  return (
    <Card as="section" labelledBy={p.id} pad="md" container className={s.col}>
      <SectionHeader id={p.id} title={p.title} />
      <ul className={`${s.rows} ${s.railList}`}>
        {lines.map((r) => (
          <li key={r.key} className={`${s.row} ${s.railRow}`}>
            <a className={`${s.rowLink} ${s.timeline}`} href={r.href}>
              <span className={s.when}>
                <span>{r.when}</span>
                {r.sub !== undefined && r.sub !== "" && (
                  <span className={s.who}>{r.sub}</span>
                )}
              </span>
              <span className={s.what}>{r.text}</span>
            </a>
          </li>
        ))}
      </ul>
      {p.foot}
    </Card>
  );
}
