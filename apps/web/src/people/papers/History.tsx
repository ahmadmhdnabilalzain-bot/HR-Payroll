import { Card } from "../../ui/kit";
import { LinkItem } from "../../ui/RowLink";
import s from "./papers.module.css";
import type { Tone } from "./words";

export interface HistoryItem {
  text: string;
  when?: string;
  tone: Tone;
  /** Where the line opens; none leaves it plain. */
  href?: string | undefined;
}

/** What happened to a record, newest last: an inset grouped list. */
export function History(p: { items: HistoryItem[] }) {
  return (
    <Card pad="none" container>
      <ul className={s.history}>
        {p.items.map((x, i) => (
          <LinkItem key={i} href={x.href}>
            <span className={s.dot} data-tone={x.tone} aria-hidden="true" />
            <span>
              {x.text}
              {x.when !== undefined && (
                <span className={s.historyWhen}>{x.when}</span>
              )}
            </span>
          </LinkItem>
        ))}
      </ul>
    </Card>
  );
}
