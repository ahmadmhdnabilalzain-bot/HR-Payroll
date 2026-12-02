import { useState } from "react";
import b from "../ui/button.module.css";
import { Drawer } from "../ui/Drawer";
import { PersonLink } from "./c-bits";
import { signed, whereEveryone, type Where } from "./c-moves";
import type { C } from "./c-use";
import { MAIN_ENTITY } from "./types";
import { Card, SectionHeader } from "../ui/kit";
import s from "./moves.module.css";

/** Who is counted in one entity, with the working in words. */
function WhoDrawer(p: { w: Where; date: string; c: C; onClose: () => void }) {
  const { w, c } = p;
  const { say } = c;
  return (
    <Drawer open onClose={p.onClose} title={say("c.w.drawer",
      { entity: c.entity(w.entityId) })}
    lede={say("c.w.lede", { date: c.day(p.date) })}>
      {w.entityId === MAIN_ENTITY ? (
        <>
          <p>{say("c.w.bankLine", { n: w.baseline,
            m: w.movedOut.length })}</p>
          {w.movedOut.length > 0 && (
            <>
              <h3 className={s.h3}>{say("c.w.movedOut")}</h3>
              <ul className={s.plain}>{w.movedOut.map((id) =>
                <li key={id}><PersonLink id={id} c={c} /></li>)}</ul>
            </>)}
        </>
      ) : w.people.length === 0 ? <p>{say("c.w.none")}</p> : (
        <ul className={s.plain}>{w.people.map((id) =>
          <li key={id}><PersonLink id={id} c={c} /></li>)}</ul>
      )}
    </Drawer>
  );
}

/** Head count per entity on a date, and what recorded moves changed. */
export function Headcount(p: { c: C }) {
  const { c } = p;
  const { say } = c;
  const [date, setDate] = useState(c.today);
  const [open, setOpen] = useState<string | null>(null);
  const bank = c.data.headline().headcount;
  const rows = whereEveryone(c.e, bank, date);
  const shown = rows.find((r) => r.entityId === open);
  return (
    <Card as="section" container pad="md" labelledBy="c-where">
      <SectionHeader level={2} id="c-where" title={say("c.w.title")} />
      <label className={s.field}>{say("c.w.date")}
        <input type="date" value={date}
          onChange={(e) => e.target.value !== "" && setDate(e.target.value)} />
      </label>
      <ul className={s.plain}>
        {rows.map((r) => (
          <li key={r.entityId} className={s.where}>
            <a href={`#/entities/profile/${r.entityId}`}>
              {c.entity(r.entityId)}</a>
            <span>{say("c.w.count", { n: r.count })}</span>
            <span className={s.muted}>{say("c.w.change",
              { d: signed(r.change) })}</span>
            <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => setOpen(r.entityId)}>{say("c.w.explain")}
              <span className="visually-hidden"> {c.entity(r.entityId)}
              </span></button>
          </li>))}
      </ul>
      <Card as="div" variant="tinted" tone="info" pad="sm" informational>
        <p className={s.line}>{say("c.w.note")}</p>
      </Card>
      {shown !== undefined && (
        <WhoDrawer w={shown} date={date} c={c}
          onClose={() => setOpen(null)} />)}
    </Card>
  );
}
