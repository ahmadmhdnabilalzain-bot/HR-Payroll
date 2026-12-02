import { Card } from "../../ui/kit/Card";
import { IconChip } from "../../ui/kit/IconChip";
import {
  Info, ListChecks, MessageCircleQuestion, Users, Wallet, FileText,
  type LucideIcon,
} from "../../ui/kit/icons";
import type { KitTone } from "../../ui/kit/tone";
import type { ReactNode } from "react";
import { Explainable } from "../../components/explain";
import type { Explanation } from "../../components/explain/types";
import s from "./Facts.module.css";

/** One fact of the strip: a figure, what it counts, where it is made. */
export interface Fact {
  id: string;
  label: string;
  value: ReactNode;
  sub: string;
  /** Where the fact is made; the whole tile opens it. */
  href: string | null;
  /** Its working; the figure opens it in the explain drawer. */
  why?: Explanation | undefined;
  /** A hairline of a real series, or null (never an invented one). */
  line?: ReactNode;
}

/**
 * The strip of facts under the hero: one card with four tiles as cells,
 * hairlines between, and the source line as the card's footer.
 * The label is the tile's link
 * (stretched over the tile, so the whole tile opens it); the figure
 * sits above that link as its own button and opens how it is worked
 * out. Without a working yet (its chunk still loading) the figure is
 * plain and a press on it lands on the link: nothing is dead.
 */
export function Facts(p: { label: string; facts: readonly Fact[];
  foot?: ReactNode }) {
  return (
    <Card container pad="none">
      <div className={s.wrap} data-facts="">
        <ul className={s.strip} aria-label={p.label}
          data-n={p.facts.length}>
          {p.facts.map((f) => <Tile key={f.id} f={f} />)}
        </ul>
        {p.foot !== undefined && <div className={s.foot}>{p.foot}</div>}
      </div>
    </Card>
  );
}

/** The icon and tone of each fact (a meaning, with a word beside it). */
const MARK: Record<string, { icon: LucideIcon; tone: KitTone }> = {
  staff: { icon: Users, tone: "accent" },
  held: { icon: Wallet, tone: "attention" },
  docs: { icon: FileText, tone: "info" },
  asks: { icon: MessageCircleQuestion, tone: "accent" },
  handling: { icon: ListChecks, tone: "accent" },
};

function Tile(p: { f: Fact }) {
  const { f } = p;
  const mark = MARK[f.id] ?? { icon: Info, tone: "neutral" as KitTone };
  return (
    <li className={s.tile}>
      <div className={s.box}>
        <IconChip icon={mark.icon} tone={mark.tone} size={36}
          className={s.chip} />
        {f.href === null
          ? <span className={s.label}>{f.label}</span>
          : <a className={`${s.label} ${s.link}`} href={f.href}>
            {f.label}</a>}
        <span className={s.row}>
          <span className={s.value}>
            <Explainable explanation={f.why} className={s.why}>
              {f.value}
            </Explainable>
          </span>
          <span className={s.line} aria-hidden="true">{f.line}</span>
        </span>
        <span className={s.sub}>{f.sub}</span>
      </div>
    </li>
  );
}
