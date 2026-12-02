import { hrefOf } from "../demo/route";
import { otherHalf, postOf } from "./b-fx";
import type { Fx } from "./b-use";
import { Card } from "../ui/kit";
import { ForeignMoney } from "./ForeignMoney";
import { GROUP_CHART } from "./data";
import { rateText } from "./money";
import type { Ccy, GJournal, GLine } from "./types";
import s from "./fx.module.css";

/** The memo in the page's language for a pay post; a recharge keeps
 * the words its author typed. */
function memoOf(fx: Fx, j: GJournal): string {
  const post = postOf(fx.es, j);
  if (post === undefined) return j.memo;
  return fx.say(j.id.endsWith("-a") ? "b.led.memoAccr" : "b.led.memoPaid",
    { month: post.month });
}

function noteOf(fx: Fx, j: GJournal, l: GLine): string {
  if (l.account === "7910") {
    return fx.say(l.debit > 0n ? "b.led.loss" : "b.led.gain");
  }
  return l.note !== "" && postOf(fx.es, j) !== undefined
    ? fx.name(l.note) : l.note;
}

function Line(p: { fx: Fx; j: GJournal; l: GLine; base: Ccy }) {
  const { fx, l } = p;
  const acct = GROUP_CHART.find((a) => a.code === l.account);
  const f = l.foreign;
  return (
    <tr data-account={l.account}>
      <td>{l.account} {acct?.name[fx.lang]}
        {l.account === "7910" && <span className={s.chip}>
          {fx.say("b.led.realised")}</span>}
        <span className={s.sub}>{noteOf(fx, p.j, l)}</span></td>
      <td className={s.num}>{l.debit > 0n && <ForeignMoney minor={l.debit}
        ccy={p.base} />}</td>
      <td className={s.num}>{l.credit > 0n && <ForeignMoney
        minor={l.credit} ccy={p.base} />}</td>
      <td>{f !== null && <>
        <ForeignMoney minor={f.amount} ccy={f.ccy} />
        <span className={s.sub}>{fx.say("b.led.atRate",
          { rate: rateText(f.rateMicro), date: fx.day(f.rateDate) })}</span>
      </>}</td>
    </tr>
  );
}

/** One posted journal: its lines in base, the foreign amount beside
 * them, and a link to the other half of an intercompany pair. */
export function Journal(p: { fx: Fx; j: GJournal; base: Ccy }) {
  const { fx, j } = p;
  const pair = otherHalf(fx.es, j);
  return (
    <Card as="article" variant="flat" container ariaLabel={j.id} pad="md">
      <header id={j.id} className={s.head}>
        <strong>{j.id}</strong> · {fx.day(j.date)}
        <span className={s.sub}>{memoOf(fx, j)}</span>
        {pair !== null && <a className={s.link}
          href={hrefOf("entities", "ledger", pair.entityId)}>
          {fx.say("b.led.pair", { id: pair.id })}</a>}
      </header>
      <div className={s.scroll}>
        <table className={s.table}>
          <caption className="visually-hidden">{j.id}</caption>
          <thead><tr>
            <th scope="col">{fx.say("b.led.account")}</th>
            <th scope="col" className={s.num}>{fx.say("b.led.debit")}</th>
            <th scope="col" className={s.num}>{fx.say("b.led.credit")}</th>
            <th scope="col">{fx.say("b.led.foreign")}</th>
          </tr></thead>
          <tbody>{j.lines.map((l, i) => (
            <Line key={i} fx={fx} j={j} l={l} base={p.base} />))}</tbody>
        </table>
      </div>
    </Card>
  );
}
