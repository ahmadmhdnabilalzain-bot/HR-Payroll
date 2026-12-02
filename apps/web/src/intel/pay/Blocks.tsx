import type { ReactNode } from "react";
import { Card, SectionHeader, StatTile } from "../../ui/kit";
import type { LucideIcon } from "../../ui/kit/icons";
import s from "./blocks.module.css";

/**
 * A titled block of the Intel pay pages (Visual v2): a kit Card with
 * its SectionHeader and an optional line of context. Same title, id
 * and lede as the old section, so the page reads the same. The block
 * holds controls (tables, buttons), so it is a container.
 */
export function Block(p: {
  id: string;
  title: string;
  lede?: string | undefined;
  children: ReactNode;
}) {
  return (
    <Card variant="flat" as="section" labelledBy={p.id} pad="md"
      container className={s.block}>
      <div className={s.stack}>
        <SectionHeader level={2} id={p.id} title={p.title} />
        {p.lede === undefined ? null : <p className={s.lede}>{p.lede}</p>}
        {p.children}
      </div>
    </Card>
  );
}

/** Headline figures as flat StatTiles (they only inform): two a row on
 * a phone, a row of four or more on a desktop. Each value is passed as
 * it was (<Money/>), so Hide amounts still masks it. */
export function Figures(p: {
  items: readonly {
    label: string;
    value: ReactNode;
    icon?: LucideIcon | undefined;
  }[];
}) {
  return (
    <ul className={s.figures}>
      {p.items.map((i) => (
        <li key={i.label} className={s.figure}>
          <StatTile flat label={i.label} value={i.value}
            {...(i.icon !== undefined ? { icon: i.icon } : {})} />
        </li>
      ))}
    </ul>
  );
}
