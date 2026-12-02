import {
  findFree,
  statusOf,
  strip,
  type Facts,
  type Slot,
  type Status,
} from "./availability";
import { endTime, type MeetingInput } from "./model";
import type { Say } from "./words";
import s from "./meetings.module.css";
import b from "../ui/button.module.css";
import { Avatar, Card, SectionHeader } from "../ui/kit";
import { useState } from "react";

/** The words for a status ("Busy: Payroll cut-off review"). */
export const statusWords = (say: Say, st: Status): string =>
  st.kind === "busy" && st.title === undefined ? say("form.st.busyPlain")
    : say(`form.st.${st.kind}`,
      { title: st.title ?? "", name: st.name ?? "" });

/** A plain warning for each person who is not working the picked day. */
export function Warnings(p: { say: Say; facts: Facts; ids: string[];
  name(id: string): string; date: string; time: string; mins: number }) {
  const out = p.ids.map((id) => ({ id, st: statusOf(p.facts, id, p.date,
    p.time, p.mins) })).filter((x) => x.st.kind !== "free" &&
    x.st.kind !== "busy" && x.st.kind !== "offShift");
  return (
    <>{out.map((x) => <p key={x.id} className={s.warn} role="status">
      {p.say("form.warn", { name: p.name(x.id),
        why: statusWords(p.say, x.st) })}</p>)}</>
  );
}

/** One person's day as hourly cells, each with its own word. */
function Strip(p: { say: Say; facts: Facts; id: string; name: string;
  date: string; day: string }) {
  const cells = strip(p.facts, p.id, p.date);
  return (
    <Card as="section" variant="flat" pad="md" informational
      ariaLabel={p.say("form.availFor", { name: p.name, date: p.day })}>
      <div className={s.stack}>
        <div className={s.stripHead}>
          <Avatar id={p.id} name={p.name} size={32} />
          <strong>{p.name}</strong>
        </div>
        <ul className={s.strip}>
          {cells.map((c) => (
            <li key={c.time} className={s.cell} data-kind={c.status.kind}
              title={statusWords(p.say, c.status)}
              aria-label={`${c.time} ${statusWords(p.say, c.status)}`}>
              <span>{c.time}</span>
              <span>{p.say(`form.sc.${c.status.kind}`)}</span>
            </li>))}
        </ul>
        {cells.some((c) => c.status.kind === "busy") && (
          <p className={s.muted}>{cells.filter((c) => c.status.kind ===
            "busy").map((c) => `${c.time} ${statusWords(p.say, c.status)}`)
            .join("; ")}</p>)}
      </div>
    </Card>
  );
}

export function Strips(p: { say: Say; facts: Facts; ids: string[];
  name(id: string): string; date: string; day: string }) {
  if (p.ids.length === 0) return null;
  return (
    <Card as="section" pad="md" informational
      ariaLabel={p.say("form.avail", { date: p.day })}>
      <SectionHeader level={2} title={p.say("form.avail", { date: p.day })} />
      <div className={s.stack}>
        <p className={s.muted}>{p.say("form.availNote")}</p>
        {p.ids.map((id) => <Strip key={id} say={p.say} facts={p.facts}
          id={id} name={p.name(id)} date={p.date} day={p.day} />)}
      </div>
    </Card>
  );
}

/** "Find a time everyone is free": the next three slots, pickable. */
export function Finder(p: { say: Say; facts: Facts; ids: string[];
  input: Pick<MeetingInput, "date" | "durationMin">;
  day(iso: string): string; use(slot: Slot): void }) {
  const [slots, setSlots] = useState<Slot[] | null>(null);
  return (
    <Card variant="flat" pad="md" container>
      <div className={s.suggest}>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          disabled={p.ids.length === 0}
          onClick={() => setSlots(findFree(p.facts, p.ids, p.input.date,
            p.input.durationMin))}>{p.say("form.find")}</button>
        {p.ids.length === 0 && <span className={s.muted}>
          {p.say("form.findFirst")}</span>}
      </div>
      {slots !== null && slots.length === 0 && <p className={s.muted}
        role="status">{p.say("form.findNone")}</p>}
      {slots !== null && slots.length > 0 && (
        <ul className={s.chips} role="status">
          {slots.map((x) => (
            <li key={`${x.date}${x.time}`}><button type="button"
              className={s.pickBtn} onClick={() => p.use(x)}>
              {p.say("form.use", { date: p.day(x.date),
                time: `${x.time}-${endTime(x.time, p.input.durationMin)}` })}
            </button></li>))}
        </ul>)}
    </Card>
  );
}

