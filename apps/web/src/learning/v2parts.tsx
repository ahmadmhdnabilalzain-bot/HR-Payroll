import type { ReactNode } from "react";
import { Explainable, type Explanation } from "../components/explain";
import { Avatar, Card, SectionHeader, StatTile } from "../ui/kit";
import type { LucideIcon } from "../ui/kit/icons";
import v from "./v2.module.css";

/** One headline figure: its words, its value and its working. */
export interface Figure {
  label: string;
  value: string | number;
  icon: LucideIcon;
  explain?: Explanation | undefined;
}

/** A row of headline figures (StatTile), each opening its working. */
export function Figures(p: { items: readonly Figure[] }) {
  return (
    <div className={v.tiles}>
      {p.items.map((f) => (
        <StatTile key={f.label} label={f.label} icon={f.icon}
          value={<Explainable explanation={f.explain}>{f.value}
          </Explainable>} />
      ))}
    </div>
  );
}

/** A titled card (SectionHeader) that holds real controls. */
export function Block(p: { id: string; title: string;
  children: ReactNode }) {
  return (
    <Card as="section" pad="md" labelledBy={p.id} container
      className={v.cols}>
      <SectionHeader level={2} id={p.id} title={p.title} />
      {p.children}
    </Card>
  );
}

/** A list of rows, each at least 44 px, with a hairline between. */
export function RowList(p: { testId?: string | undefined;
  children: ReactNode }) {
  return <ul className={v.rows} data-testid={p.testId}>{p.children}</ul>;
}

/** A person: their face (32 px) beside their name, which is a link. */
export function Person(p: { id: string; name: string; href: string;
  children?: ReactNode }) {
  return (
    <span className={v.person}>
      <Avatar id={p.id} name={p.name} size={32} />
      <span className={v.main}>
        <a className={v.link} href={p.href}>{p.name}</a>
        {p.children}
      </span>
    </span>
  );
}
