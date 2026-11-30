import type { Fx } from "./b-use";
import { ForeignMoney } from "./ForeignMoney";
import { allRates, rateText, type Converted } from "./money";
import type { EntityPay, PayLine } from "./pay";
import type { MonthlyPay } from "./types";
import s from "./fx.module.css";

/** One conversion: gross x rate / rate of base, half up, with rows. */
function Step(p: { fx: Fx; w: Converted; title: string; got: bigint }) {
  const { say, day, es } = p.fx;
  const w = p.w;
  const rows = allRates(es);
  const row = (id: string | null, ccy: string) => {
    const r = rows.find((x) => x.id === id);
    return r === undefined ? say("b.ex.aed") : say("b.ex.row", { id: r.id,
      ccy, rate: rateText(r.rateMicro), date: day(r.date),
      entered: day(r.on), source: r.source });
  };
  return (
    <li>
      <strong>{p.title}</strong>
      <span className={s.sub}>{say("b.ex.at", { date: day(w.date) })}</span>
      <span className={s.sub}>{row(w.fromRow, w.from)}</span>
      <span className={s.sub}>{row(w.toRow, w.to)}</span>
      <span>{say("b.ex.calc", { from: w.from, to: w.to,
        a: rateText(w.fromRate), b: rateText(w.toRate) })}{" "}
        <ForeignMoney minor={w.foreign} ccy={w.from} /> = {" "}
        <ForeignMoney minor={p.got} ccy={w.to} /></span>
    </li>
  );
}

/** The full working of a payslip's conversion, step by step. */
export function PayExplain(p: { fx: Fx; pay: EntityPay; line: PayLine;
  basic: MonthlyPay }) {
  const { say } = p.fx;
  const { line, pay } = p;
  return (
    <ol className={s.steps}>
      <li><strong>{say("b.ex.gross")}</strong>{" "}
        <ForeignMoney minor={p.basic.basic} ccy={line.ccy} /> +{" "}
        <ForeignMoney minor={p.basic.housing} ccy={line.ccy} /> +{" "}
        <ForeignMoney minor={p.basic.transport} ccy={line.ccy} /> ={" "}
        <ForeignMoney minor={line.gross} ccy={line.ccy} /></li>
      <Step fx={p.fx} w={line.accrual} got={line.accrued}
        title={say("b.ex.accrual")} />
      <Step fx={p.fx} w={line.working} got={line.paid}
        title={say("b.ex.paid")} />
      <li><strong>{say("b.ex.diff")}</strong>{" "}
        <ForeignMoney minor={line.paid} ccy={pay.base} /> −{" "}
        <ForeignMoney minor={line.accrued} ccy={pay.base} /> ={" "}
        <ForeignMoney minor={line.difference} ccy={pay.base} signed />
        <span className={s.sub}>{say("b.ex.diffNote")}</span></li>
    </ol>
  );
}
