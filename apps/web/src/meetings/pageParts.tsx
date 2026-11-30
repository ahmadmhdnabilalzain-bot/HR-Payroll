import { PageHead } from "../ui/templates";
import type { ReactNode } from "react";
import type { Reply } from "./model";
import s from "./page.module.css";
import type { Say } from "./words";

export function Wrap(p: { title: string; children: ReactNode }) {
  return (
    <div className={s.wrap}>
      <PageHead title={p.title} />
      {p.children}
    </div>
  );
}

export function Pill(p: { reply: Reply; say: Say }) {
  return <span className={s.status} data-state={p.reply}>
    {p.say(`core.reply.${p.reply}`)}</span>;
}

/** A heading with its content, named for assistive tech. */
export function Part(p: { id: string; title: string;
  children: ReactNode }) {
  return (
    <section aria-labelledby={p.id} className={s.wrap} style={{ padding: 0 }}>
      <h2 className={s.h2} id={p.id}>{p.title}</h2>
      {p.children}
    </section>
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
