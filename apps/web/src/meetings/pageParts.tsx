import { PageHead } from "../ui/templates";
import type { ReactNode } from "react";
import { Card, SectionHeader, StatusChip, type KitTone } from "../ui/kit";
import type { Reply } from "./model";
import s from "./page.module.css";
import type { Say } from "./words";

/** The tone of each reply: the word says the state, the tint helps. */
const TONE: Record<Reply, KitTone> = { pending: "neutral",
  accepted: "positive", declined: "neutral", proposed: "attention" };

export function Wrap(p: { title: string; children: ReactNode }) {
  return (
    <div className={s.wrap}>
      <PageHead title={p.title} />
      {p.children}
    </div>
  );
}

export function Pill(p: { reply: Reply; say: Say }) {
  return <StatusChip tone={TONE[p.reply]}>
    {p.say(`core.reply.${p.reply}`)}</StatusChip>;
}

/** A titled block on the page, named for assistive tech. */
export function Part(p: { id: string; title: string;
  children: ReactNode }) {
  return (
    <Card as="section" labelledBy={p.id} pad="md" container>
      <SectionHeader level={2} id={p.id} title={p.title} />
      <div className={s.body}>{p.children}</div>
    </Card>
  );
}

export const hhmm = (t: string): string => t.slice(0, 5);

/** A list of lines, or "Nothing noted." */
export function Lines(p: { items: string[]; say: Say }) {
  return p.items.length === 0 ? <p className={s.muted}>
    {p.say("minutes.nothing")}</p> : (
    <ul className={s.list}>
      {p.items.map((x, i) => <li key={i}>{x}</li>)}
    </ul>);
}
