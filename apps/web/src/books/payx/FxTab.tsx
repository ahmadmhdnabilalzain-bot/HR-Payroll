import {
  fils,
  payxConvert,
  payxExchange,
  payxFormatRate,
  payxFxRun,
  payxParseRate,
} from "@payroll/engine";
import { useId, useState } from "react";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import b from "../../ui/button.module.css";
import { Card, SectionHeader } from "../../ui/kit";
import { amountsHidden, MONEY_MASK } from "../../ui/mask";
import { Money } from "../../ui/Money";
import { Empty } from "../../ui/templates";
import { useDemo } from "../../demo/state";
import { useBooks } from "../api";
import { Alert, DecideBar, Fig, Foreign, Pill, useSend, Working }
  from "./Bits";
import { conversionExplain, differenceExplain, fxOwedExplain }
  from "./explain";
import { FxForm } from "./FxForm";
import { parseMinor, plainMinor } from "./fmt";
import { fxRoom, payxWorld, type FxBillView } from "./model";
import { useSay } from "./words";
import styles from "./payx-pages.module.css";
import s from "../../ledger/ledger.module.css";

function Pay(p: { bill: FxBillView; n: number }) {
  const { api } = useBooks();
  const say = useSay();
  const send = useSend();
  const id = useId();
  const hidden = amountsHidden(useDemo().state);
  const room = fxRoom(p.bill);
  const [open, setOpen] = useState(false);
  const [amt, setAmt] = useState(plainMinor(room));
  const [rate, setRate] = useState("");
  const [src, setSrc] = useState("");
  const [rd, setRd] = useState(api.today);
  const [tried, setTried] = useState<string | null>(null);
  const r = payxParseRate(rate);
  const f = parseMinor(amt);
  const view = r.ok && f !== null && f > 0n && f <= room ? payxFxRun(
    { foreign: p.bill.owedForeign, netAed: p.bill.run.left.netAed,
      vat: p.bill.run.left.vat }, [{ id: "x", kind: "pay", foreign: f,
      payAed: payxConvert(f, r.rate) }]).steps[0] : undefined;
  if (!open) {
    return (
      <button type="button" className={`${b.btn} ${b.secondary}`}
        onClick={() => setOpen(true)}>{say("pay.open")}</button>);
  }
  const kind = view === undefined ? "none" : payxExchange(view.difference);
  const go = (e: { preventDefault(): void }): void => {
    e.preventDefault();
    const why = send({ kind: "payx-fx-pay", id: `fxp-${p.n}`,
      billId: p.bill.id, foreign: Number(f ?? 0n),
      rate: r.ok ? Number(r.rate) : 0, rateSource: src.trim(),
      rateDate: rd, paidOn: api.today });
    setTried(why);
    if (why === null) setOpen(false);
  };
  return (
    <Card as="section" labelledBy={id} variant="flat" pad="md">
      <form className={styles.form} onSubmit={go}>
        <SectionHeader id={id} level={3} title={say("pay.title",
          { number: p.bill.number })} />
        <p className={s.note}>{say("pay.note")}</p>
        <div className={styles.fields}>
          <div className={s.field}>
            <label htmlFor={`pa-${p.bill.id}`}>{say("pay.amount",
              { cur: p.bill.currency })}</label>
            <input id={`pa-${p.bill.id}`} inputMode="decimal" dir="ltr"
              className={`${s.input} ${s.num}`}
              value={hidden ? MONEY_MASK : amt} readOnly={hidden}
              onChange={(e) => setAmt(e.target.value)} />
          </div>
          <div className={s.field}>
            <label htmlFor={`pr-${p.bill.id}`}>{say("pay.rate")}</label>
            <input id={`pr-${p.bill.id}`} inputMode="decimal" dir="ltr"
              className={`${s.input} ${s.num}`} value={rate}
              onChange={(e) => setRate(e.target.value)} />
          </div>
          <div className={s.field}>
            <label htmlFor={`ps-${p.bill.id}`}>{say("form.source")}</label>
            <input id={`ps-${p.bill.id}`} className={s.input} value={src}
              onChange={(e) => setSrc(e.target.value)} />
          </div>
          <div className={s.field}>
            <label htmlFor={`pd-${p.bill.id}`}>{say("form.rateDate")}</label>
            <input id={`pd-${p.bill.id}`} type="date" className={s.input}
              value={rd} onChange={(e) => setRd(e.target.value)} />
          </div>
          {view !== undefined && (
            <p className={`${s.note} ${styles.wide}`} aria-live="polite">
              {say(`pay.preview.${kind}` as "pay.preview.none")}{" "}
              <Money value={fils(view.difference < 0n ? -view.difference
                : view.difference)} size="sm" tween={false} />
            </p>)}
        </div>
        <Alert code={tried} say={say} />
        <div className={styles.actions}>
          <button type="submit" className={`${b.btn} ${b.primary}`}
            disabled={!api.canAct}>{say("pay.save")}</button>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => setOpen(false)}>{say("cancel")}</button>
        </div>
      </form>
    </Card>
  );
}

function Row(p: { bill: FxBillView; n: number }) {
  const say = useSay();
  const { lang } = useLocale();
  const { api } = useBooks();
  const [show, setShow] = useState(false);
  const x = p.bill;
  return (
    <li className={s.item}>
      <div className={s.itemMain}>
        <strong>{x.supplierName}, {x.number}</strong>
        <span className={s.note}>{say("row.rate", { cur: x.currency,
          rate: payxFormatRate(x.rate), source: x.rateSource,
          date: formatDate(x.rateDate, lang) })}</span>
        <span className={s.note}><Pill>{say(`state.${x.state}`)}</Pill>
          {" "}<Foreign minor={x.conv.foreignTotal} cur={x.currency} />
          {" = "}<Fig v={x.gross} why={conversionExplain(x, say)}
            size="sm" /></span>
        {x.state === "signed" && (
          <span className={s.note}>{say("row.owed")}{" "}
            <Fig v={x.owedAed} why={fxOwedExplain(x, say)} size="sm" />
            {" ("}<Foreign minor={x.owedForeign} cur={x.currency} />{")"}
          </span>)}
        {x.state === "declined" && (
          <span className={s.note}>{say("row.declined",
            { reason: x.declineReason })}</span>)}
        {show && <Working conv={x.conv} cur={x.currency} vat={x.vat}
          say={say} names={x.lines.map((l) => l.description)}
          rate={payxFormatRate(x.rate)} />}
        <div className={styles.actions}>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            aria-expanded={show} onClick={() => setShow(!show)}>
            {say(show ? "row.hideWork" : "row.showWork")}</button>
        </div>
        {x.state === "waiting" && api.canAct && <DecideBar id={x.id} by={x.by}
          kind="payx-fx-decide" />}
        {x.state === "signed" && api.canAct && fxRoom(x) > 0n && (
          <Pay bill={x} n={p.n} />)}
      </div>
    </li>
  );
}

/** The foreign-currency bills tab: entry, the list, payment, difference. */
export function FxTab() {
  const { log, api } = useBooks();
  const say = useSay();
  const w = payxWorld(log);
  const pays = w.fx.flatMap((x) => x.pays.map((p) => ({ x, p })));
  const nPays = pays.length + 1;
  return (
    <div className={styles.stack}>
      {api.canAct && api.s.role !== "it" && <FxForm />}
      <div {...(w.fx.length === 0 ? { "data-static": "" } : {})}>
        <Card as="section" ariaLabel={say("list.title")} pad="md">
          <SectionHeader title={say("list.title")} />
          {w.fx.length === 0 ? <Empty compact title={say("list.none")} /> : (
            <ul className={s.list}>
              {w.fx.map((x) => <Row key={x.id} bill={x} n={nPays} />)}
            </ul>)}
        </Card>
      </div>
      <Card as="section" ariaLabel={say("diff.title")} pad="md">
        <SectionHeader title={say("diff.title")} />
        <p className={s.note}>{say("diff.note")}</p>
        {pays.length === 0 ? <Empty compact title={say("diff.none")} /> : (
          <ul className={s.list}>
            {pays.map(({ x, p }) => (
              <li key={p.id} className={s.item}>
                <div className={s.itemMain}>
                  <strong>{x.supplierName}, {x.number}</strong>
                  <span className={s.note}>{say("diff.row", {
                    rate: payxFormatRate(p.rate), source: p.rateSource })}
                  </span>
                </div>
                <span>
                  {p.step === null ? null : (
                    <>
                      {say(`diff.${payxExchange(p.step.difference)}` as
                        "diff.none")}{" "}
                      <Fig v={p.step.difference < 0n ? -p.step.difference
                        : p.step.difference}
                      why={differenceExplain(x, p.id, say)} size="sm" />
                    </>)}
                </span>
              </li>))}
          </ul>)}
      </Card>
    </div>
  );
}
