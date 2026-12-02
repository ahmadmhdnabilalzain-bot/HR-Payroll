import { useState } from "react";
import { Avatar } from "../ui/kit";
import { MAX_INVITEES } from "./model";
import type { Say } from "./words";
import s from "./meetings.module.css";

export interface Option { id: string; name: string }

/**
 * Search the people the viewer may invite by name and pick them as
 * chips (at most 30). Each chip removes itself; each match adds.
 */
export function PeoplePicker(p: { say: Say; options: Option[];
  chosen: string[]; onChange(ids: string[]): void }) {
  const { say, chosen } = p;
  const [q, setQ] = useState("");
  const name = (id: string): string =>
    p.options.find((o) => o.id === id)?.name ?? id;
  const needle = q.trim().toLowerCase();
  const hits = p.options.filter((o) => !chosen.includes(o.id) &&
    o.name.toLowerCase().includes(needle)).slice(0, 40);
  const full = chosen.length >= MAX_INVITEES;
  return (
    <div className={s.field}>
      <span id="mt-people">{say("form.f.people")}</span>
      <ul className={s.chips} aria-labelledby="mt-people">
        {chosen.length === 0 && <li className={s.muted}>
          {say("form.noPeople")}</li>}
        {chosen.map((id) => (
          <li key={id}><button type="button" className={s.chip}
            aria-label={say("form.remove", { name: name(id) })}
            onClick={() => p.onChange(chosen.filter((x) => x !== id))}>
            <Avatar id={id} name={name(id)} size={24} />
            {name(id)} <span aria-hidden="true">x</span></button></li>))}
      </ul>
      <p className={s.muted} aria-live="polite">{say("form.count",
        { n: chosen.length, max: MAX_INVITEES })}</p>
      <input type="search" value={q} aria-label={say("form.f.search")}
        placeholder={say("form.f.search")} disabled={full}
        onChange={(e) => setQ(e.target.value)} />
      {hits.length === 0 ? <p className={s.muted}>{say("form.noMatch")}</p>
        : (
          <ul className={s.pickList}>
            {hits.map((o) => (
              <li key={o.id}><button type="button" className={s.pickRow}
                disabled={full} aria-label={say("form.add",
                  { name: o.name })}
                onClick={() => p.onChange([...chosen, o.id])}>
                <Avatar id={o.id} name={o.name} size={32} />
                + {o.name}</button></li>))}
          </ul>)}
    </div>
  );
}
