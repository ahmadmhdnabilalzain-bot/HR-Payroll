import { useState } from "react";
import { Explainable } from "../components/explain/Explain";
import { hrefOf, navigate } from "../demo/route";
import b from "../ui/button.module.css";
import { useRowLink } from "../ui/RowLink";
import { useToast } from "../ui/Toast";
import { Amt, crumb, Page, Status, Tabs } from "./Bits";
import { receivedBy } from "./derive";
import type { Order, Receipt } from "./model";
import { stockPort } from "./ports";
import { purchasePostings } from "./postings";
import { mayReceiveOn, receiveCap, undoStop } from "./receipt-derive";
import { acctLabel, receiptExplain, receivedLines, receivedValue } from
  "./receipt-explain";
import { qtyOf, qtyText } from "./receipt-qty";
import { stockIntents } from "./stock-intents";
import type { Pur } from "./usePur";
import { Empty } from "../ui/templates";
import { Card, SectionHeader } from "../ui/kit";
import g from "./purchase-gr.module.css";
import pc from "./purchase.module.css";
import s from "../payables/payables.module.css";

/** Goods receipt (area 4): the list, the form and one receipt. */

function ReceiptRow(p: { pur: Pur; r: Receipt }) {
  const { pur, r } = p;
  const o = pur.p.orders.find((x) => x.id === r.orderId);
  const row = useRowLink({ href: hrefOf("purchase", "receipts", r.id) });
  return (
    <li {...row} className={row.className}>
      <Card variant="flat" pad="sm" container><div className={s.rowMain}>
        <a href={hrefOf("purchase", "receipts", r.id)}>
          <strong>{r.number}</strong></a>
        <span>{o?.number ?? ""} {o === undefined ? ""
          : pur.supplier(o.supplierId)}</span>
        <span className={s.muted}>{pur.say("gr.rowMeta", {
          date: pur.day(r.date), who: pur.who(r.by) })}</span>
        {r.deliveryNote !== "" && <span className={s.muted}>
          {pur.say("gr.noteNo", { n: r.deliveryNote })}</span>}
      </div></Card>
    </li>
  );
}

function WaitingRow(p: { pur: Pur; o: Order }) {
  const { pur, o } = p;
  const href = pur.can.buy ? hrefOf("purchase", "receipts", "new", o.id)
    : hrefOf("purchase", "orders", o.id);
  const row = useRowLink({ href });
  const got = receivedBy(pur.p, o.id);
  const any = o.lines.some((l) => (got[l.id] ?? 0) > 0);
  return (
    <li {...row} className={row.className}>
      <Card variant="flat" pad="sm" container><div className={s.rowMain}>
        <strong>{o.number}</strong>
        <span>{pur.supplier(o.supplierId)}</span>
        <span className={s.muted}>{pur.say(any ? "gr.partly"
          : "gr.nothingYet")}</span>
      </div>
      <div className={s.rowSide}>
        <a className={`${b.btn} ${pur.can.buy ? b.primary : b.quiet}`}
          href={href}>{pur.say(pur.can.buy ? "gr.record"
            : "gr.openOrder")}</a>
      </div></Card>
    </li>
  );
}

/** `#/purchase/receipts`: every receipt, and orders waiting for goods. */
export function ReceiptList(p: { pur: Pur }) {
  const { pur } = p;
  const { say } = pur;
  const [order, setOrder] = useState("");
  const [sup, setSup] = useState("");
  const [q, setQ] = useState("");
  const waiting = pur.p.orders.filter((o) => mayReceiveOn(pur.p, o,
    pur.pay));
  const orderOf = (id: string) => pur.p.orders.find((x) => x.id === id);
  const withGoods = pur.p.orders.filter((o) => pur.p.receipts.some((r) =>
    r.orderId === o.id));
  const sups = [...new Set(withGoods.map((o) => o.supplierId))];
  const needle = q.trim().toLowerCase();
  const rows = [...pur.p.receipts].reverse().filter((r) => {
    const o = orderOf(r.orderId);
    if (order !== "" && r.orderId !== order) return false;
    if (sup !== "" && o?.supplierId !== sup) return false;
    if (needle === "") return true;
    return [r.number, r.deliveryNote, r.note, o?.number ?? "",
      o === undefined ? "" : pur.supplier(o.supplierId)]
      .some((t) => t.toLowerCase().includes(needle));
  });
  return (
    <Page title={say("gr.title")}>
      <Tabs at="receipts" say={say} />
      <p className={s.muted}>{say(pur.pay === null ? "gr.introOff"
        : "gr.intro")}</p>
      <Card as="section" labelledBy="gr-waiting" container>
        <SectionHeader id="gr-waiting" title={say("gr.waiting")} />
        {waiting.length === 0 &&
          <Empty compact title={say("gr.noneWaiting")} />}
        <ul className={pc.rows}>
          {waiting.map((o) => <WaitingRow key={o.id} pur={pur} o={o} />)}
        </ul>
      </Card>
      <Card as="section" labelledBy="gr-all" container>
        <SectionHeader id="gr-all" title={say("gr.all")} />
      <div className={g.filters}>
        <label className={s.field}>{say("gr.byOrder")}
          <select value={order} onChange={(e) => setOrder(e.target.value)}>
            <option value="">{say("gr.any")}</option>
            {withGoods.map((o) => <option key={o.id} value={o.id}>
              {o.number}</option>)}
          </select></label>
        <label className={s.field}>{say("gr.bySupplier")}
          <select value={sup} onChange={(e) => setSup(e.target.value)}>
            <option value="">{say("gr.any")}</option>
            {sups.map((id) => <option key={id} value={id}>
              {pur.supplier(id) || id}</option>)}
          </select></label>
        <label className={s.field}>{say("gr.search")}
          <input type="search" value={q}
            onChange={(e) => setQ(e.target.value)} /></label>
      </div>
      {pur.p.receipts.length === 0 && <Empty compact title={say("gr.none")} />}
      {pur.p.receipts.length > 0 && rows.length === 0 && (
        <Empty compact title={say("gr.noMatch")} />)}
        <ul className={pc.rows}>
          {rows.map((r) => <ReceiptRow key={r.id} pur={pur} r={r} />)}
        </ul>
      </Card>
    </Page>
  );
}

/** `#/purchase/receipts/new/<orderId>`: record goods received. */
export function ReceiptForm(p: { pur: Pur; orderId: string }) {
  const { pur } = p;
  const { say } = pur;
  const toast = useToast();
  const o = pur.p.orders.find((x) => x.id === p.orderId);
  const got = o === undefined ? {} : receivedBy(pur.p, o.id);
  const [date, setDate] = useState(pur.today);
  const [dn, setDn] = useState("");
  const [note, setNote] = useState("");
  const [qty, setQty] = useState<Record<string, string>>(() =>
    Object.fromEntries((o?.lines ?? []).map((l) => [l.id, qtyText(
      Math.max(0, l.qtyMilli - (got[l.id] ?? 0)))])));
  const [tried, setTried] = useState(false);
  if (o === undefined) {
    return <Page title={say("gr.formTitle")}><Tabs at="receipts" say={say} />
      <p className={s.error}>{say("gr.orderGone")}</p></Page>;
  }
  const head = say("gr.formHeading", { n: o.number });
  if (!pur.can.buy || !mayReceiveOn(pur.p, o, pur.pay)) {
    return <Page title={head}><Tabs at="receipts" say={say} />
      {crumb(pur, "gr.back", ["receipts"])}
      <Card variant="tinted" tone="attention">
        <p>{say(pur.can.buy ? "gr.orderNotOpen" : "gr.cannotBuy")}</p>
      </Card>
      <p><a href={hrefOf("purchase", "orders", o.id)}>{say("gr.openOrder")}
      </a></p></Page>;
  }
  const cap = pur.p.settings.overReceiptBp;
  const read = o.lines.map((l) => ({ l, n: qtyOf(qty[l.id] ?? "") }));
  const bad = read.filter((x) => x.n === null);
  const over = read.filter((x) => x.n !== null && (got[x.l.id] ?? 0) +
    x.n > receiveCap(x.l.qtyMilli, cap));
  const none = read.every((x) => x.n === null || x.n === 0);
  const dateBad = date === "" || date > pur.today || date < o.on;
  const problems = [
    ...(dateBad ? [say("gr.errDate")] : []),
    ...bad.map((x) => say("gr.errQty", { what: x.l.description })),
    ...over.map((x) => say("gr.errOver", { what: x.l.description,
      pct: (cap / 100).toFixed(1) })),
    ...(none && bad.length === 0 ? [say("gr.errNone")] : []),
  ];
  const save = (): void => {
    setTried(true);
    if (problems.length > 0) return;
    const id = `grn-${pur.p.next.receipt}`;
    pur.act({ type: "pur-gr-receive", orderId: o.id, date,
      lines: read.map((x) => ({ orderLineId: x.l.id, qtyMilli: x.n ?? 0 })),
      deliveryNote: dn, note, by: pur.me, on: pur.today });
    toast.show(say("gr.saved"), () => pur.act({ type: "pur-gr-undo", id,
      by: pur.me }));
    navigate("purchase", "receipts", id);
  };
  return (
    <Page title={head}>
      <Tabs at="receipts" say={say} />
      {crumb(pur, "gr.back", ["receipts"])}
      <p className={s.muted}>{say("gr.formIntro", { sup:
        pur.supplier(o.supplierId) })}</p>
      <Card container><div className={s.form}>
        <label className={s.field}>{say("gr.date")}
          <input type="date" value={date} max={pur.today} min={o.on}
            onChange={(e) => setDate(e.target.value)} /></label>
        <label className={s.field}>{say("gr.dn")}
          <input value={dn} maxLength={80}
            onChange={(e) => setDn(e.target.value)} /></label>
      </div></Card>
      <Card container><div className={s.scroll}>
        <table className={s.table}>
          <thead><tr><th>{say("gr.line")}</th>
            <th className={s.num}>{say("gr.ordered")}</th>
            <th className={s.num}>{say("gr.before")}</th>
            <th className={s.num}>{say("gr.now")}</th></tr></thead>
          <tbody>
            {o.lines.map((l) => (
              <tr key={l.id}><td>{l.description}</td>
                <td className={s.num}>{qtyText(l.qtyMilli)}</td>
                <td className={s.num}>{qtyText(got[l.id] ?? 0)}</td>
                <td className={s.num}>
                  <input className={g.qty} inputMode="decimal" dir="ltr"
                    aria-label={say("gr.nowOf", { what: l.description })}
                    value={qty[l.id] ?? ""} onChange={(e) => setQty({
                      ...qty, [l.id]: e.target.value })} /></td></tr>))}
          </tbody>
        </table>
      </div></Card>
      <p className={s.muted}>{say("gr.capNote", {
        pct: (cap / 100).toFixed(1) })}</p>
      {stockPort().on && <p className={s.muted}>{say("gr.stockOn")}</p>}
      <div className={s.form}>
        <label className={s.field}>{say("gr.noteLabel")}
          <textarea value={note} maxLength={300}
            onChange={(e) => setNote(e.target.value)} /></label>
        {tried && problems.length > 0 && (
          <ul className={s.checks} role="alert">
            {problems.map((x) => <li key={x}>{x}</li>)}</ul>)}
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={save}>{say("gr.save")}</button>
          <a className={`${b.btn} ${b.quiet}`}
            href={hrefOf("purchase", "receipts")}>{say("cancel")}</a>
        </div>
      </div>
    </Page>
  );
}

const STOP_WORD = { "not-yours": "gr.undoNotYours", closed: "gr.undoClosed",
  billed: "gr.undoBilled" } as const;

/** `#/purchase/receipts/<id>`: one receipt, its value, where it shows. */
export function ReceiptPage(p: { pur: Pur; id: string }) {
  const { pur } = p;
  const { say } = pur;
  const toast = useToast();
  const r = pur.p.receipts.find((x) => x.id === p.id);
  const o = r === undefined ? undefined
    : pur.p.orders.find((x) => x.id === r.orderId);
  if (r === undefined || o === undefined) {
    return <Page title={say("gr.title")}><Tabs at="receipts" say={say} />
      {crumb(pur, "gr.back", ["receipts"])}
      <p className={s.error}>{say("gr.gone")}</p></Page>;
  }
  const stock = stockPort();
  const ls = receivedLines(pur.p, o, r, stock);
  const sup = pur.supplier(o.supplierId);
  const why = receiptExplain(r, o, sup, ls, say, pur.lang);
  const stop = undoStop(pur.p, r, pur.me, pur.pay);
  const journal = purchasePostings(pur.state, "S").find((j) =>
    j.id === `auto:purchase:grn:${r.id}`);
  const moves = stock.on ? stockIntents(pur.state).filter((x) =>
    x.id.startsWith(`gr:${r.id}:`)) : [];
  const undo = (): void => {
    pur.act({ type: "pur-gr-undo", id: r.id, by: pur.me });
    toast.show(say("gr.undone"));
    navigate("purchase", "receipts");
  };
  return (
    <Page title={say("gr.heading", { n: r.number })}>
      <Tabs at="receipts" say={say} />
      {crumb(pur, "gr.back", ["receipts"])}
      <div className={s.actions}>
        <Status state="signed-off" word={say("gr.recorded")} />
      </div>
      <Card variant="flat" container>
      <ul className={s.where}>
        <li><strong>{say("gr.order")}</strong> <a href={hrefOf("purchase",
          "orders", o.id)}>{o.number}</a></li>
        <li><strong>{say("gr.supplier")}</strong> {sup || "-"}</li>
        <li><strong>{say("gr.date")}</strong> {pur.day(r.date)}</li>
        <li><strong>{say("gr.dn")}</strong> {r.deliveryNote || "-"}</li>
        <li><strong>{say("gr.by")}</strong> {pur.who(r.by)}, {pur.day(r.on)}
        </li>
        {r.note !== "" && <li><strong>{say("gr.noteLabel")}</strong> {r.note}
        </li>}
      </ul>
      </Card>
      <Card container><div className={s.scroll}>
        <table className={s.table}>
          <thead><tr><th>{say("gr.line")}</th>
            <th className={s.num}>{say("gr.ordered")}</th>
            <th className={s.num}>{say("gr.before")}</th>
            <th className={s.num}>{say("gr.thisOne")}</th>
            <th className={s.num}>{say("gr.value")}</th></tr></thead>
          <tbody>
            {ls.map((l) => (
              <tr key={l.orderLineId}><td>{l.description}</td>
                <td className={s.num}>{qtyText(l.orderedMilli)}</td>
                <td className={s.num}>{qtyText(l.beforeMilli)}</td>
                <td className={s.num}>{qtyText(l.nowMilli)}</td>
                <td className={s.num}><Amt n={l.value} /></td></tr>))}
          </tbody>
          <tfoot><tr><th colSpan={4}>{say("gr.valueTotal")}</th>
            <td className={s.num}><Explainable explanation={why}>
              <Amt n={receivedValue(ls)} /></Explainable></td></tr></tfoot>
        </table>
      </div></Card>
      {stock.on && <Card variant="tinted" tone="info">
        <p>{say("gr.stockEffect", { n: moves.length })}</p></Card>}
      {stop === null && (
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={undo}>{say("gr.undo")}</button></div>)}
      {stop !== null && stop !== "not-yours" && r.by === pur.me && (
        <p className={s.muted}>{say(STOP_WORD[stop])}</p>)}
      <Card as="section" labelledBy="gr-where" container>
      <SectionHeader id="gr-where" title={say("gr.where")} />
      <ul className={s.where}>
        <li>{say("gr.whereList")} <a href={hrefOf("purchase", "receipts")}>
          {say("tab.receipts")}</a></li>
        <li>{say("gr.whereOrder")} <a href={hrefOf("purchase", "orders",
          o.id)}>{o.number}</a></li>
        <li>{journal === undefined ? say("gr.whereNoJournal")
          : say("gr.whereJournal", { dr: journal.lines.filter((l) =>
            l.debit > 0n).map((l) => acctLabel(l.account, pur.lang))
            .join(", "), cr: acctLabel("2020", pur.lang) })}</li>
        {pur.pay !== null && <li>{say("gr.whereBills")} <a href={hrefOf(
          "purchase", "bills")}>{say("tab.bills")}</a></li>}
      </ul>
      </Card>
    </Page>
  );
}
