import { fils } from "@payroll/engine";
import { useId, useState } from "react";
import { billTotal, billVat } from "../../payables/bills";
import { tryAmt } from "../../payables/util";
import { supplierOf, world } from "../../payables/world";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import b from "../../ui/button.module.css";
import { Card, SectionHeader } from "../../ui/kit";
import { Money } from "../../ui/Money";
import { Empty } from "../../ui/templates";
import { useBooks } from "../api";
import { Alert, DecideBar, Fig, Foreign, Pill, useSend } from "./Bits";
import { apOwedExplain, creditExplain } from "./explain";
import { parseMinor } from "./fmt";
import { apCredits, apOwed, apRoom, fxRoom, payxWorld, type CreditView }
  from "./model";
import { useSay } from "./words";
import styles from "./payx-pages.module.css";
import s from "../../ledger/ledger.module.css";

/** A payables bill the notes may name: booked or paid, with a total. */
function apBills(p: ReturnType<typeof world>) {
  return p.bills.filter((x) => x.state === "booked" || x.state === "paid")
    .map((x) => ({ bill: x, gross: BigInt(billTotal(x)),
      vat: BigInt(billVat(x)), paid: x.state === "paid",
      supplier: supplierOf(p, x.supplierId)?.name ?? "" }));
}

function Form() {
  const { api, log } = useBooks();
  const say = useSay();
  const send = useSend();
  const id = useId();
  const w = payxWorld(log);
  const pw = world(api.s.payables);
  const ap = apBills(pw);
  const [pick, setPick] = useState("");
  const [number, setNumber] = useState("");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [tried, setTried] = useState<string | null>(null);
  const [kind, id2] = pick.split(":");
  const fx = kind === "fx" ? w.fx.find((x) => x.id === id2) : undefined;
  const a = kind === "ap" ? ap.find((x) => x.bill.id === id2) : undefined;
  const room = fx !== undefined ? fxRoom(fx) : a === undefined ? 0n
    : apRoom(w, a.bill.id, a.gross, a.paid);
  const go = (e: { preventDefault(): void }): void => {
    e.preventDefault();
    const n = fx !== undefined ? parseMinor(amount) : (() => {
      const t = tryAmt(amount);
      return t === null ? null : BigInt(t);
    })();
    if (n === null || (fx === undefined && a === undefined)) {
      setTried("bad-amount");
      return;
    }
    const byAcct = new Map<string, number>();
    for (const l of a?.bill.lines ?? []) {
      byAcct.set(l.account, (byAcct.get(l.account) ?? 0) + l.net);
    }
    const why = send({ kind: "payx-credit", id: `cn-${w.credits.length + 1}`,
      of: fx !== undefined ? "fx" : "ap", billId: id2 ?? "",
      number: number.trim(), date: api.today, amount: Number(n),
      reason: reason.trim(), base: a === undefined ? null : {
        supplierName: a.supplier, number: a.bill.number,
        gross: Number(a.gross), vat: Number(a.vat),
        accounts: [...byAcct].map(([account, net]) => ({ account, net })),
        remaining: Number(room) } });
    setTried(why);
    if (why === null) {
      setNumber("");
      setAmount("");
      setReason("");
    }
  };
  return (
    <Card as="section" labelledBy={id} pad="md">
      <form className={styles.form} onSubmit={go}>
        <SectionHeader id={id} title={say("cn.form")} />
        <p className={s.note}>{say("cn.note")}</p>
        <div className={styles.fields}>
          <div className={s.field}>
            <label htmlFor="cn-bill">{say("cn.bill")}</label>
            <select id="cn-bill" className={s.select} value={pick}
              onChange={(e) => setPick(e.target.value)}>
              <option value="">{say("form.pick")}</option>
              {ap.map((x) => <option key={x.bill.id} value={`ap:${x.bill.id}`}>
                {x.supplier}, {x.bill.number}</option>)}
              {w.fx.filter((x) => x.state === "signed").map((x) => (
                <option key={x.id} value={`fx:${x.id}`}>
                  {x.supplierName}, {x.number} ({x.currency})</option>))}
            </select>
          </div>
          {(fx !== undefined || a !== undefined) && (
            <p className={`${s.note} ${styles.wide}`} aria-live="polite">
              {say("cn.room")}{" "}
              {fx !== undefined ? <Foreign minor={room} cur={fx.currency} />
                : <Money value={fils(room)} size="sm" tween={false} />}</p>)}
          <div className={s.field}>
            <label htmlFor="cn-no">{say("cn.number")}</label>
            <input id="cn-no" className={s.input} value={number}
              onChange={(e) => setNumber(e.target.value)} />
          </div>
          <div className={s.field}>
            <label htmlFor="cn-amt">{fx !== undefined
              ? say("cn.amountFx", { cur: fx.currency }) : say("cn.amount")}
            </label>
            <input id="cn-amt" inputMode="decimal" dir="ltr"
              className={`${s.input} ${s.num}`} value={amount}
              onChange={(e) => setAmount(e.target.value)} />
          </div>
          <div className={`${s.field} ${styles.wide}`}>
            <label htmlFor="cn-why">{say("cn.reason")}</label>
            <textarea id="cn-why" className={s.area} value={reason}
              onChange={(e) => setReason(e.target.value)} />
          </div>
        </div>
        <Alert code={tried} say={say} />
        <div className={styles.actions}>
          <button type="submit" className={`${b.btn} ${b.primary}`}
            disabled={!api.canAct || api.s.role === "it"}>
            {say("cn.send")}</button>
        </div>
      </form>
    </Card>
  );
}

function Note(p: { c: CreditView; cur: string }) {
  const say = useSay();
  const { lang } = useLocale();
  const { api } = useBooks();
  const { c, cur } = p;
  return (
    <li className={s.item}>
      <div className={s.itemMain}>
        <strong>{c.supplierName}, {c.number}</strong>
        <span className={s.note}>{say("cn.against", { bill: c.billNumber,
          date: formatDate(c.date, lang) })}</span>
        <span className={s.note}><Pill>{say(`state.${c.state}`)}</Pill>{" "}
          {c.of === "fx" ? <Foreign minor={c.amount} cur={cur} />
            : <Money value={fils(c.amount)} size="sm" tween={false} />}
          {c.state !== "declined" && c.aed > 0n && (
            <>{" = "}<Fig v={c.aed - c.vat} why={creditExplain(c, say)}
              size="sm" />{" + "}{say("cn.vat")}{" "}
            <Money value={fils(c.vat)} size="sm" tween={false} /></>)}
        </span>
        <span className={s.note}>{c.reason}</span>
        {c.state === "declined" && (
          <span className={s.note}>{say("row.declined",
            { reason: c.declineReason })}</span>)}
        {c.state === "waiting" && api.canAct && (
          <DecideBar id={c.id} by={c.by} kind="payx-credit-decide" />)}
      </div>
    </li>
  );
}

/** Credit notes against supplier bills, and what is owed after them. */
export function CreditTab() {
  const { api, log } = useBooks();
  const say = useSay();
  const w = payxWorld(log);
  const ap = apBills(world(api.s.payables));
  return (
    <div className={styles.stack}>
      {api.canAct && api.s.role !== "it" && <Form />}
      <Card as="section" ariaLabel={say("cn.list")} pad="md">
        <SectionHeader title={say("cn.list")} />
        {w.credits.length === 0 ? <Empty compact title={say("cn.none")} />
          : <ul className={s.list}>
            {w.credits.map((c) => (
              <Note key={c.id} c={c} cur={w.fx.find((x) =>
                x.id === c.billId)?.currency ?? "AED"} />))}</ul>}
      </Card>
      <Card as="section" ariaLabel={say("owed.title")} pad="md">
        <SectionHeader title={say("owed.title")} />
        <p className={s.note}>{say("owed.note")}</p>
        {ap.length === 0 ? <Empty compact title={say("owed.none")} /> : (
          <ul className={s.list}>
            {ap.map((x) => {
              const credits = apCredits(w, x.bill.id, "signed")
                .reduce((n, c) => n + c.amount, 0n);
              const owed = apOwed(w, x.bill.id, x.gross, x.paid);
              return (
                <li key={x.bill.id} className={s.item}>
                  <div className={s.itemMain}>
                    <strong>{x.supplier}, {x.bill.number}</strong>
                    <span className={s.note}>{say("owed.row")}{" "}
                      <Money value={fils(x.gross)} size="sm" tween={false} />
                      {" − "}<Money value={fils(credits)} size="sm"
                        tween={false} /></span>
                    {owed < 0n && <span className={s.note}>
                      {say("owed.over")}</span>}
                  </div>
                  <Fig v={owed} size="sm" why={apOwedExplain({
                    id: x.bill.id, number: x.bill.number,
                    supplier: x.supplier, gross: x.gross, credits,
                    paid: x.paid ? x.gross : 0n, owed }, say)} />
                </li>);
            })}
          </ul>)}
      </Card>
    </div>
  );
}
