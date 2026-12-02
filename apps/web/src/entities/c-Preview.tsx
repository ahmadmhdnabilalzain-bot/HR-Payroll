import { sayWhy } from "./words";
import { hrefOf } from "../demo/route";
import { accountName, pairBalances, rateLabel, workingOf,
  type Preview } from "./c-recharge";
import type { C } from "./c-use";
import { ForeignMoney } from "./ForeignMoney";
import { Working } from "./c-Working";
import type { RechargeInput } from "./ic";
import { entityNow } from "./pay";
import type { GJournal } from "./types";
import { Card, SectionHeader } from "../ui/kit";
import s from "./moves.module.css";

/** One half of the pair: its two lines, the rate used, the working. */
export function Half(p: { j: GJournal; i: RechargeInput; c: C }) {
  const { j, i, c } = p;
  const { say } = c;
  const base = entityNow(c.e, j.entityId)!.baseCcy;
  const w = workingOf(c.e, j.entityId, i);
  const f = j.lines[0]?.foreign ?? null;
  return (
    <Card as="div" variant="flat" container pad="sm" className={s.half}>
      <h4 className={s.h3}>{say("c.v.in", { entity: c.entity(j.entityId),
        ccy: base })}</h4>
      <ul className={s.plain}>
        {j.lines.map((l, n) => (
          <li key={n} className={s.jline}>
            <span>{say(l.debit > 0n ? "c.v.dr" : "c.v.cr")}{" "}
              {l.account} {accountName(l.account, c.lang)}</span>
            <ForeignMoney minor={l.debit > 0n ? l.debit : l.credit}
              ccy={base} />
          </li>))}
      </ul>
      {f !== null && (
        <p className={s.muted}>{say("c.v.rate", { rate: rateLabel(f.rateMicro),
          ccy: f.ccy, row: f.rateRow ?? "-", date: c.day(f.rateDate) })}
        {" "}<ForeignMoney minor={f.amount} ccy={f.ccy} /></p>)}
      <Working w={w} c={c} />
    </Card>
  );
}

/** The pair that posting would make, or why it cannot be shown. */
export function PreviewPair(p: { pv: Preview | null; i: RechargeInput;
  c: C }) {
  const { pv, i, c } = p;
  const { say } = c;
  return (
    <Card as="section" container pad="md" labelledBy="c-prev">
      <SectionHeader level={3} id="c-prev" title={say("c.v.title")} />
      {pv === null && <p className={s.muted}>{say("c.v.wait")}</p>}
      {pv?.kind === "none" && pv.missing === null && (
        <p className={s.muted}>{sayWhy(say, pv.reason)}</p>)}
      {pv?.kind === "none" && pv.missing !== null && (
        <p className={s.muted}>{say("c.p.noRate", { ccy: pv.missing.ccy,
          date: c.day(pv.missing.date) })}{" "}
        <a href={hrefOf("entities", "rates")}>{say("c.p.addRate")}</a></p>)}
      {pv?.kind === "pair" && (
        <>
          <div className={s.pair}>
            {pv.journals.map((j) =>
              <Half key={j.id} j={j} i={i} c={c} />)}
          </div>
          <p className={s.muted} data-check={pairBalances(pv.journals)}>
            {say(pairBalances(pv.journals) ? "c.v.balanced"
              : "c.v.unbalanced")}</p>
        </>)}
    </Card>
  );
}
