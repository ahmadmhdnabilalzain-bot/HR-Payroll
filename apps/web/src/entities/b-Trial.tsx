import { useState } from "react";
import { Drawer } from "../ui/Drawer";
import b from "../ui/button.module.css";
import { Card, SectionHeader } from "../ui/kit";
import type { Fx } from "./b-use";
import { ForeignMoney } from "./ForeignMoney";
import { GROUP_CHART } from "./data";
import { sum } from "./money";
import { trialBalance } from "./ic";
import type { Ccy, GJournal } from "./types";
import s from "./fx.module.css";

/** The trial balance in the entity's base currency, with its working. */
export function Trial(p: { fx: Fx; js: GJournal[]; base: Ccy }) {
  const { say } = p.fx;
  const [open, setOpen] = useState(false);
  const rows = trialBalance(p.js);
  const dr = sum(rows.map((r) => r.debit));
  const cr = sum(rows.map((r) => r.credit));
  return (
    <Card as="section" container ariaLabel={say("b.led.trial")} pad="md">
      <SectionHeader level={2} title={say("b.led.trial")} />
      <div className={s.scroll}>
        <table className={s.table}>
          <caption className="visually-hidden">{say("b.led.trial")}
          </caption>
          <thead><tr>
            <th scope="col">{say("b.led.account")}</th>
            <th scope="col" className={s.num}>{say("b.led.debit")}</th>
            <th scope="col" className={s.num}>{say("b.led.credit")}</th>
          </tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.account}>
              <td>{r.account} {GROUP_CHART.find((a) => a.code ===
                r.account)?.name[p.fx.lang]}</td>
              <td className={s.num}><ForeignMoney minor={r.debit}
                ccy={p.base} /></td>
              <td className={s.num}><ForeignMoney minor={r.credit}
                ccy={p.base} /></td>
            </tr>))}</tbody>
          <tfoot><tr><td>{say("b.pay.total")}</td>
            <td className={s.num}><ForeignMoney minor={dr} ccy={p.base} />
            </td>
            <td className={s.num}><ForeignMoney minor={cr} ccy={p.base} />
            </td></tr></tfoot>
        </table>
      </div>
      <p role="status">{say(dr === cr ? "b.led.balanced"
        : "b.led.unbalanced")}</p>
      <button type="button" className={`${b.btn} ${b.secondary}`}
        aria-haspopup="dialog" onClick={() => setOpen(true)}>
        {say("b.explain")}</button>
      <Drawer open={open} onClose={() => setOpen(false)}
        title={say("b.explain")} lede={say("b.led.trial")}>
        <ol className={s.steps}>
          {p.js.map((j) => (
            <li key={j.id}><strong>{j.id}</strong>{" "}
              {p.fx.day(j.date)}{" "}
              <ForeignMoney minor={sum(j.lines.map((l) => l.debit))}
                ccy={p.base} />
              <span className={s.sub}>{say("b.led.exJournal")}</span></li>))}
          <li>{say("b.led.exSum")}{" "}
            <ForeignMoney minor={dr} ccy={p.base} /> = {" "}
            <ForeignMoney minor={cr} ccy={p.base} /></li>
        </ol>
      </Drawer>
    </Card>
  );
}
