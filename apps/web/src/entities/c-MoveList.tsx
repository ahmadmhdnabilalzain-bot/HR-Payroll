import { hrefOf } from "../demo/route";
import { EntityChip, PersonLink } from "./c-bits";
import { moveStatus, newestFirst } from "./c-moves";
import type { C } from "./c-use";
import { Card, SectionHeader, StatusChip } from "../ui/kit";
import s from "./moves.module.css";

/** Recorded moves, newest first; every name and chip is a link. */
export function MoveList(p: { c: C }) {
  const { c } = p;
  const { say } = c;
  const moves = newestFirst(c.e.moves);
  return (
    <Card as="section" container pad="md" labelledBy="c-list">
      <SectionHeader level={2} id="c-list" title={say("c.m.list")} />
      {moves.length === 0 ? <p className={s.muted}>{say("c.m.empty")}</p> : (
        <ul className={s.cards} aria-label={say("c.m.list")}>
          {moves.map((m) => {
            const st = moveStatus(m, c.today);
            return (
              <li key={m.id} className={s.card}>
                <div className={s.cardHead}>
                  <strong><PersonLink id={m.personId} c={c} /></strong>
                  <StatusChip quiet
                    tone={st === "scheduled" ? "info" : "positive"}>
                    {say(st === "scheduled" ? "c.m.sched" : "c.m.done")}
                  </StatusChip>
                </div>
                <div className={s.chips}>
                  <EntityChip id={m.from} c={c} />
                  <span aria-hidden="true">{"→"}</span>
                  <EntityChip id={m.to} c={c} />
                </div>
                <span>{say("c.m.line", { date: c.day(m.effective) })}</span>
                <span className={s.muted}>{say("c.m.centre",
                  { cc: m.costCentre })}</span>
                <span className={s.muted}>{say("c.m.reason",
                  { reason: m.reason })}</span>
                <span className={s.muted}>{say("c.m.by",
                  { who: c.person(m.by), when: c.day(m.on) })}</span>
                {m.pay !== null && (
                  <a href={hrefOf("entities", "pay", m.personId)}>
                    {say("c.m.paySet")}</a>)}
              </li>);
          })}
        </ul>
      )}
    </Card>
  );
}
