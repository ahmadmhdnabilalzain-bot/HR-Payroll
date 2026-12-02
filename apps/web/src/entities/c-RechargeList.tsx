import { hrefOf } from "../demo/route";
import { EntityChip } from "./c-bits";
import { workingOf } from "./c-recharge";
import { Working } from "./c-Working";
import type { C } from "./c-use";
import { ForeignMoney } from "./ForeignMoney";
import { entityNow } from "./pay";
import { memoIn } from "./seed";
import type { GJournal, Recharge } from "./types";
import { Card, SectionHeader } from "../ui/kit";
import s from "./moves.module.css";

/** One half in its entity's base currency, the agreed amount kept. */
function HalfRow(p: { j: GJournal; r: Recharge; c: C }) {
  const { j, r, c } = p;
  const { say } = c;
  const base = entityNow(c.e, j.entityId)!.baseCcy;
  const amount = j.lines[0]?.debit ?? 0n;
  return (
    <Card as="div" variant="flat" container pad="sm"
      className={s.half}>
      <strong>{say("c.r.half", { entity: c.entity(j.entityId) })}</strong>
      <ForeignMoney minor={amount} ccy={base} />
      {j.lines[0]?.foreign != null && (
        <span className={s.muted}>{say("c.r.kept")}:{" "}
          <ForeignMoney minor={r.amount} ccy={r.ccy} /></span>)}
      <Working w={workingOf(c.e, j.entityId, r)} c={c} />
      <a href={hrefOf("entities", "ledger", j.entityId)}>
        {say("c.r.ledger", { entity: c.entity(j.entityId) })}</a>
    </Card>
  );
}

/** Posted recharges, newest first, each with its two halves. */
export function RechargeList(p: { c: C }) {
  const { c } = p;
  const { say } = c;
  const all = [...c.e.recharges].reverse();
  return (
    <Card as="section" container pad="md" labelledBy="c-rlist">
      <SectionHeader level={2} id="c-rlist" title={say("c.r.list")} />
      {all.length === 0 ? <p className={s.muted}>{say("c.r.empty")}</p> : (
        <ul className={s.cards} aria-label={say("c.r.list")}>
          {all.map((r) => (
            <li key={r.id} className={s.card}>
              <div className={s.cardHead}>
                <strong>{r.id}</strong>
                <span>{c.day(r.date)}</span>
              </div>
              <div className={s.chips}>
                <EntityChip id={r.from} c={c} />
                <span aria-hidden="true">{"→"}</span>
                <EntityChip id={r.to} c={c} />
              </div>
              <span>{memoIn(r, c.lang)}</span>
              <span>{say("c.r.agreed")}:{" "}
                <ForeignMoney minor={r.amount} ccy={r.ccy} /></span>
              <div className={s.pair}>
                {r.journals.map((j) =>
                  <HalfRow key={j.id} j={j} r={r} c={c} />)}
              </div>
              <span className={s.muted}>{say("c.r.by",
                { who: c.person(r.by), when: c.day(r.on) })}</span>
            </li>))}
        </ul>
      )}
    </Card>
  );
}
