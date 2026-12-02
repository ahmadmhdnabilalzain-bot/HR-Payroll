import { hrefOf } from "../demo/route";
import { usedRate } from "./b-fx";
import type { Fx } from "./b-use";
import { ForeignMoney } from "./ForeignMoney";
import { allRates, rateText } from "./money";
import type { Entity } from "./types";
import type { EntityPay } from "./pay";
import { GROUP_EMPLOYEES } from "./data";
import { Card } from "../ui/kit";
import s from "./fx.module.css";

/** The month's pay of one entity: a row a person, with totals. */
export function PayRows(p: { fx: Fx; entity: Entity; pay: EntityPay;
  onSet: ((id: string) => void) | null }) {
  const { say, name, day, lang, es } = p.fx;
  const all = allRates(es);
  const centre = (c: string): string =>
    p.entity.costCentres.find((x) => x.code === c)?.name[lang] ?? c;
  return (
    <Card as="div" container pad="sm">
      <div className={s.scroll}>
        <table className={s.table}>
          <caption className="visually-hidden">{say("b.pay.table")}</caption>
          <thead><tr>
            <th scope="col">{say("b.pay.person")}</th>
            <th scope="col">{say("b.pay.centre")}</th>
            <th scope="col">{say("b.pay.paidIn")}</th>
            <th scope="col" className={s.num}>{say("b.pay.gross")}</th>
            <th scope="col">{say("b.pay.rate")}</th>
            <th scope="col" className={s.num}>
              {say("b.pay.base", { ccy: p.pay.base })}</th>
            <th scope="col" className={s.num}>{say("b.pay.diff")}</th>
            {p.onSet !== null && <th scope="col">{say("b.set.title")}</th>}
          </tr></thead>
          <tbody>
            {p.pay.lines.map((l) => {
              const u = usedRate(all, l.working);
              const job = GROUP_EMPLOYEES.find((g) => g.id === l.personId)
                ?.job[lang];
              return (
                <tr key={l.personId} data-person={l.personId}>
                  <td><a className={s.link}
                    href={hrefOf("entities", "pay", l.personId)}>
                    {name(l.personId)}</a>
                    {job !== undefined && <span className={s.sub}>{job}</span>}
                  </td>
                  <td>{centre(l.costCentre)}</td>
                  <td>{l.ccy}</td>
                  <td className={s.num}><ForeignMoney minor={l.gross}
                    ccy={l.ccy} /></td>
                  <td dir="ltr">{u === null ? say("b.pay.noRate") :
                    say("b.pay.rateOn", { rate: rateText(u.micro),
                      date: day(u.row.date) })}</td>
                  <td className={s.num}><ForeignMoney minor={l.paid}
                    ccy={p.pay.base} /></td>
                  <td className={s.num}><ForeignMoney minor={l.difference}
                    ccy={p.pay.base} signed /></td>
                  {p.onSet !== null && <td>
                    <button type="button" className={s.link}
                      onClick={() => p.onSet?.(l.personId)}>
                      {say("b.set.open")}<span className="visually-hidden">
                        {" "}{name(l.personId)}</span></button></td>}
                </tr>);
            })}
          </tbody>
          <tfoot><tr>
            <td colSpan={3}>{say("b.pay.total")}</td>
            <td className={s.num}>{say("b.pay.mixed")}</td>
            <td />
            <td className={s.num}><ForeignMoney minor={p.pay.paid}
              ccy={p.pay.base} /></td>
            <td className={s.num}><ForeignMoney minor={p.pay.difference}
              ccy={p.pay.base} signed /></td>
            {p.onSet !== null && <td />}
          </tr></tfoot>
        </table>
      </div>
    </Card>
  );
}
