import { useState } from "react";
import { hrefOf } from "../demo/route";
import { Drawer } from "../ui/Drawer";
import b from "../ui/button.module.css";
import { Page } from "./b-Page";
import { PayExplain } from "./b-PayExplain";
import { PaySet } from "./b-PaySet";
import { findPayLine, usedRate } from "./b-fx";
import { useFx } from "./b-use";
import { ForeignMoney } from "./ForeignMoney";
import { GROUP_EMPLOYEES, GROUP_MONTH } from "./data";
import { allRates, rateText } from "./money";
import { entityNow, members } from "./pay";
import { formatMonth } from "../i18n/format";
import s from "./fx.module.css";

/** `#/entities/pay/<personId>`: the payslip in the PAID currency, then
 * what it was converted to, with the full working in a drawer. */
export function Payslip(p: { id: string }) {
  const fx = useFx();
  const { say, es, lang, day, name, access } = fx;
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState(false);
  const found = findPayLine(es, p.id, GROUP_MONTH);
  const back = <p><a className={s.link} href={hrefOf("entities", "pay")}>
    {say("b.slip.back")}</a></p>;
  if (found === null) {
    return <Page title={say("b.slip.none")}>{back}</Page>;
  }
  const { pay, line } = found;
  const e = entityNow(es, pay.entityId)!;
  const m = members(es, pay.entityId, pay.cutOff)
    .find((x) => x.personId === p.id)!;
  const u = usedRate(allRates(es), line.working);
  const job = GROUP_EMPLOYEES.find((g) => g.id === p.id)?.job[lang];
  const lh = e.letterhead;
  const rows: [string, bigint][] = [["b.slip.basic", m.pay.basic],
    ["b.slip.housing", m.pay.housing], ["b.slip.transport", m.pay.transport]];
  return (
    <Page title={say("b.slip.title", { who: name(p.id) })}>
      {back}
      <article className={s.slip} aria-label={say("b.slip.label")}>
        <header className={s.head}>
          <strong>{lh.line1[lang]}</strong>
          <span className={s.muted}>{lh.line2[lang]}</span>
          <span className={s.muted} dir="ltr">{lh.phone} {lh.email}</span>
        </header>
        <div className={s.kv}><span>{name(p.id)}{job !== undefined &&
          ` · ${job}`}</span><span>{say("b.slip.month",
          { month: formatMonth(GROUP_MONTH, lang) })}</span></div>
        {rows.map(([k, v]) => (
          <div key={k} className={s.kv}><span>{say(k)}</span>
            <ForeignMoney minor={v} ccy={line.ccy} /></div>))}
        <div className={s.kv}><strong>{say("b.slip.paidIn",
          { ccy: line.ccy })}</strong>
          <ForeignMoney minor={line.gross} ccy={line.ccy} /></div>
        {u === null ? <p className={s.muted}>{say("b.slip.same",
          { ccy: pay.base })}</p> : (
          <p>{say("b.slip.conv", { base: pay.base, rate: rateText(u.micro),
            date: day(pay.payDate), entered: day(u.row.on),
            source: u.row.source })}{" "}
            <ForeignMoney minor={line.paid} ccy={pay.base} /></p>)}
        <footer className={s.muted}>{lh.footer[lang]}</footer>
      </article>
      <p>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          aria-haspopup="dialog" onClick={() => setOpen(true)}>
          {say("b.explain")}</button>{" "}
        {access.money && <button type="button"
          className={`${b.btn} ${b.secondary}`}
          onClick={() => setEdit(true)}>{say("b.set.open")}</button>}
      </p>
      {edit && <PaySet fx={fx} personId={p.id}
        onDone={() => setEdit(false)} />}
      <Drawer open={open} onClose={() => setOpen(false)}
        title={say("b.explain")}
        lede={say("b.slip.title", { who: name(p.id) })}>
        <PayExplain fx={fx} pay={pay} line={line} basic={m.pay} />
      </Drawer>
    </Page>
  );
}
