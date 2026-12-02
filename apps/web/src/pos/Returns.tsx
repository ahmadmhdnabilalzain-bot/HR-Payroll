import { useState } from "react";
import { hrefOf } from "../demo/route";
import { DownloadPdf } from "../pdf";
import { Card, SectionHeader } from "../ui/kit";
import b from "../ui/button.module.css";
import { Amt, Back, Err, Page, Tabs } from "./Bits";
import { planReturn } from "./plan";
import { returnPdf } from "./receiptPdf";
import type { Pos } from "./usePos";
import {
  openShift,
  returnedOf,
  returnOf,
  saleByNumber,
  saleOf,
  shiftOf,
} from "./world";
import s from "./pos.module.css";

/** `#/pos/returns`: find a receipt, and the returns already made. */
export function ReturnList(p: { pos: Pos }) {
  const { pos } = p;
  const { say, w } = pos;
  const [text, setText] = useState("");
  const [msg, setMsg] = useState("");
  const find = (): void => {
    const x = saleByNumber(w, text);
    if (x === undefined) { setMsg(say("rf.notFound")); return; }
    setMsg("");
    window.location.hash = hrefOf("pos", "returns", x.id);
  };
  return (
    <Page title={say("rf.title")}>
      <Tabs at="returns" say={say} office={pos.canPrice} />
      <p className={s.muted}>{say("rf.intro")}</p>
      {openShift(w) === undefined && <Card as="div" pad="sm"
        variant="tinted" tone="attention" container>
        <p className={s.note}>{say("rf.needShift")} <a href={hrefOf("pos",
          "till")}>{say("rf.toTill")}</a></p></Card>}
      <Card as="div" pad="md" container>
        <form className={s.scan} onSubmit={(e) => { e.preventDefault();
          find(); }}>
          <label className={s.field}>{say("rf.find")}
            <input value={text} dir="ltr" autoComplete="off"
              onChange={(e) => setText(e.target.value)} /></label>
          <button type="submit" className={`${b.btn} ${b.primary}`}>
            {say("rf.findDo")}</button>
        </form>
      </Card>
      <Err text={msg} />
      <SectionHeader level={2} title={say("rf.made")} />
      {w.returns.length === 0 && <p className={s.muted}>{say("rf.none")}</p>}
      <Card as="div" pad="none" container>
        <ul className={s.rows}>
          {[...w.returns].reverse().map((r) => (
            <li key={r.id} className={s.row}>
              <div className={s.rowMain}>
                <a href={hrefOf("pos", "returns", r.id)}>
                  <strong>{r.number}</strong></a>
                <span className={s.muted}>{say("rf.rowOf", { no:
                  saleOf(w, r.saleId)?.number ?? "" })}</span>
                <span className={s.muted}>{pos.day(r.date)}</span>
              </div>
              <div className={s.rowSide}><Amt n={r.total} /></div>
            </li>))}
        </ul>
      </Card>
    </Page>
  );
}

/** `#/pos/returns/<sale id>`: choose lines and units to take back. */
export function ReturnForm(p: { pos: Pos; id: string }) {
  const { pos } = p;
  const { say, w } = pos;
  const sale = saleOf(w, p.id);
  const [qty, setQty] = useState<Record<string, string>>({});
  const [reason, setReason] = useState("");
  const [err, setErr] = useState("");
  if (sale === undefined) {
    return <Page title={say("rf.title")}>
      <Tabs at="returns" say={say} office={pos.canPrice} />
      <Back say={say} k="rf.back" rest={["returns"]} />
      <p className={s.muted}>{say("rf.gone")}</p></Page>;
  }
  const pick = sale.lines.map((l) => ({ lineId: l.id,
    qty: /^\d{1,4}$/.test((qty[l.id] ?? "").trim())
      ? Number((qty[l.id] ?? "").trim()) : 0 }));
  const a = { saleId: sale.id, lines: pick, reason, by: pos.me,
    on: pos.today };
  const ctx = { seat: pos.seat, log: pos.state.ledgerLog, host: pos.state };
  const plan = planReturn(w, ctx, a);
  const refund = (): void => {
    if (!plan.ok) { setErr(say(`why.${plan.why}`)); return; }
    setErr("");
    pos.act({ type: "pos-return", ...a });
    window.location.hash = hrefOf("pos", "returns",
      `ret-${w.returns.length + 1}`);
  };
  return (
    <Page title={say("rf.heading", { no: sale.number })}>
      <Tabs at="returns" say={say} office={pos.canPrice} />
      <Back say={say} k="rf.back" rest={["returns"]} />
      {sale.void !== null && <p className={s.note}>{say("why.voided")}</p>}
      <Card as="div" pad="none" container>
        <ul className={s.rows}>
          {sale.lines.map((l) => {
            const done = returnedOf(w, l.id);
            const left = l.qty - done.qty;
            return (
              <li key={l.id} className={s.row}>
                <div className={s.rowMain}>
                  <strong>{pos.nameOf(l)}</strong>
                  <span className={s.muted}>{say("rf.sold", { n: l.qty,
                    back: done.qty, left })}</span>
                </div>
                <div className={s.rowSide}>
                  <label className={s.field}>
                    <span className="visually-hidden">{say("rf.units",
                      { name: pos.nameOf(l) })}</span>
                    <input value={qty[l.id] ?? ""} inputMode="numeric"
                      dir="ltr" placeholder="0"
                      aria-label={say("rf.units", { name: pos.nameOf(l) })}
                      onChange={(e) => setQty({ ...qty, [l.id]:
                        e.target.value })} /></label>
                </div>
              </li>);
          })}
        </ul>
      </Card>
      <Card as="div" pad="md" container>
        <label className={s.field}>{say("rf.reasonIn")}
          <input value={reason}
            onChange={(e) => setReason(e.target.value)} /></label>
        {plan.ok && <ul className={s.where}>
          <li><strong>{say("rf.total")}</strong><Amt n={plan.value.total} />
          </li>
          {plan.value.refunds.map((x, i) => (
            <li key={i}><strong>{x.method === "cash" ? say("rf.toCash")
              : say("rf.toCard")}</strong><Amt n={x.amount} /></li>))}
        </ul>}
        <p className={s.muted}>{say("rf.rule")}</p>
        <Err text={err} />
        <button type="button" className={`${b.btn} ${b.primary}`}
          onClick={refund}>{say("rf.do")}</button>
      </Card>
    </Page>
  );
}

/** `#/pos/returns/ret-<n>`: the refund receipt. */
export function ReturnPage(p: { pos: Pos; id: string }) {
  const { pos } = p;
  const { say, w } = pos;
  const r = returnOf(w, p.id);
  if (r === undefined) {
    return <Page title={say("rf.title")}>
      <Tabs at="returns" say={say} office={pos.canPrice} />
      <p className={s.muted}>{say("rf.gone")}</p></Page>;
  }
  const sale = saleOf(w, r.saleId);
  const names = { shift: shiftOf(w, r.shiftId)?.number ?? "",
    cashier: pos.who(r.by), day: pos.day, footer: "" };
  return (
    <Page title={say("rf.receiptHeading", { no: r.number })}>
      <Tabs at="returns" say={say} office={pos.canPrice} />
      <Back say={say} k="rf.back" rest={["returns"]} />
      <Card as="section" pad="md" container ariaLabel={say("rf.label")}>
        <p className={s.demo}>{say("rc.demo")}</p>
        <ul className={s.where}>
          <li><strong>{say("rf.of")}</strong>
            {sale === undefined ? "-" : <a href={hrefOf("pos", "sales",
              sale.id)}>{sale.number}</a>}</li>
          <li><strong>{say("rc.shift")}</strong>{names.shift}</li>
          <li><strong>{say("rc.cashier")}</strong>{names.cashier}</li>
          <li><strong>{say("rc.date")}</strong>{pos.day(r.date)}</li>
          <li><strong>{say("rf.reason")}</strong>{r.reason}</li>
        </ul>
        <div className={s.scroll}>
          <table className={s.table}>
            <thead><tr><th>{say("rc.item")}</th>
              <th className={s.num}>{say("rc.qty")}</th>
              <th className={s.num}>{say("t.net")}</th>
              <th className={s.num}>{say("t.vat")}</th></tr></thead>
            <tbody>
              {r.lines.map((l) => {
                const x = sale?.lines.find((y) => y.id === l.lineId);
                return (
                  <tr key={l.lineId}><td>{x === undefined ? "-"
                    : pos.nameOf(x)}</td>
                  <td className={s.num}>{pos.num(l.qty)}</td>
                  <td className={s.num}><Amt n={l.net} /></td>
                  <td className={s.num}><Amt n={l.vat} /></td></tr>);
              })}
            </tbody>
          </table>
        </div>
        <ul className={s.where}>
          <li><strong>{say("rf.total")}</strong><Amt n={r.total} /></li>
          {r.refunds.map((x, i) => (
            <li key={i}><strong>{x.method === "cash" ? say("rf.toCash")
              : say("rf.toCard")}</strong><Amt n={x.amount} />
            {x.method === "card" && <span className={s.muted}>
              {say("rc.cardAccepted", { ref: x.ref })}</span>}</li>))}
        </ul>
        <p className={s.honest}>{say("rc.demoNote")}</p>
        <div className={s.actions}>
          <DownloadPdf label={say("rc.pdf")}
            filename={`refund-${r.number}.pdf`}
            doc={() => returnPdf(r, sale, names, say, pos.lang)} />
        </div>
      </Card>
    </Page>
  );
}
