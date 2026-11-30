import { useState } from "react";
import { Explainable } from "../components/explain/Explain";
import { hrefOf, navigate } from "../demo/route";
import b from "../ui/button.module.css";
import { useRowLink } from "../ui/RowLink";
import { useToast } from "../ui/Toast";
import { Amt, headState, Page, Status, Tabs, trail } from
  "./Bits";
import { DocSheet, Facts } from "./doc";
import { DataTable, type Column } from "../ui/DataTable";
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
import g from "./purchase-gr.module.css";
import s from "../payables/payables.module.css";

/** Goods receipt (area 4): the list, the form and one receipt. */

function WaitingRow(p: { pur: Pur; o: Order }) {
  const { pur, o } = p;
  const href = pur.can.buy ? hrefOf("purchase", "receipts", "new", o.id)
    : hrefOf("purchase", "orders", o.id);
  const row = useRowLink({ href });
  const got = receivedBy(pur.p, o.id);
  const any = o.lines.some((l) => (got[l.id] ?? 0) > 0);
  return (
    <li {...row} className={`${row.className} ${s.row}`}>
      <div className={s.rowMain}>
        <strong>{o.number}</strong>
        <span>{pur.supplier(o.supplierId)}</span>
        <span className={s.muted}>{pur.say(any ? "gr.partly"
          : "gr.nothingYet")}</span>
      </div>
      <div className={s.rowSide}>
        <a className={`${b.btn} ${pur.can.buy ? b.primary : b.quiet}`}
          href={href}>{pur.say(pur.can.buy ? "gr.record"
            : "gr.openOrder")}</a>
      </div>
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
  const cols: Column<Receipt>[] = [
    { key: "n", head: say("col.number"), cell: (r) => r.number },
    { key: "o", head: say("col.order"),
      cell: (r) => orderOf(r.orderId)?.number ?? "" },
    { key: "s", head: say("col.supplier"), cell: (r) => {
      const o = orderOf(r.orderId);
      return o === undefined ? "" : pur.supplier(o.supplierId);
    } },
    { key: "d", head: say("col.date"), cell: (r) => pur.day(r.date) },
    { key: "b", head: say("col.by"), cell: (r) => pur.who(r.by) },
    { key: "t", head: say("col.dnote"), cell: (r) => r.deliveryNote }];
  return (
    <Page title={say("gr.title")}>
      <Tabs at="receipts" say={say} />
      <p className={s.muted}>{say(pur.pay === null ? "gr.introOff"
        : "gr.intro")}</p>
      <h2 className={s.h2}>{say("gr.waiting")}</h2>
      {waiting.length === 0 && <Empty compact title={say("gr.noneWaiting")} />}
      <ul className={s.rows}>
        {waiting.map((o) => <WaitingRow key={o.id} pur={pur} o={o} />)}
      </ul>
      <h2 className={s.h2}>{say("gr.all")}</h2>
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
      {rows.length > 0 && <DataTable caption={say("gr.title")}
        columns={cols} rows={rows} rowKey={(r) => r.id}
        href={(r) => hrefOf("purchase", "receipts", r.id)} />}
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
    return <Page title={head}
      crumbs={trail(pur, "gr.title", ["receipts"])}>
      <Tabs at="receipts" say={say} />
      <p className={s.note}>{say(pur.can.buy ? "gr.orderNotOpen"
        : "gr.cannotBuy")}</p>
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
    <Page title={head}
      crumbs={trail(pur, "gr.title", ["receipts"])}>
      <Tabs at="receipts" say={say} />
      <p className={s.muted}>{say("gr.formIntro", { sup:
        pur.supplier(o.supplierId) })}</p>
      <div className={s.form}>
        <label className={s.field}>{say("gr.date")}
          <input type="date" value={date} max={pur.today} min={o.on}
            onChange={(e) => setDate(e.target.value)} /></label>
        <label className={s.field}>{say("gr.dn")}
          <input value={dn} maxLength={80}
            onChange={(e) => setDn(e.target.value)} /></label>
      </div>
      <div className={s.scroll}>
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
      </div>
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
    return <Page title={say("gr.title")}
      crumbs={trail(pur, "gr.title", ["receipts"])}>
      <Tabs at="receipts" say={say} />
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
  const cols: Column<(typeof ls)[number]>[] = [
    { key: "l", head: say("gr.line"), cell: (l) => l.description },
    { key: "o", head: say("gr.ordered"), end: true,
      cell: (l) => qtyText(l.orderedMilli) },
    { key: "b", head: say("gr.before"), end: true,
      cell: (l) => qtyText(l.beforeMilli) },
    { key: "t", head: say("gr.thisOne"), end: true,
      cell: (l) => qtyText(l.nowMilli) },
    { key: "v", head: say("gr.value"), end: true,
      cell: (l) => <Amt n={l.value} /> }];
  return (
    <Page title={say("gr.heading", { n: r.number })}
      crumbs={trail(pur, "gr.title", ["receipts"])}
      state={headState("signed-off", say("gr.recorded"))}>
      <Tabs at="receipts" say={say} />
      <DocSheet pur={pur} label={say("doc.gr")} title={say("doc.gr")}
        reference={r.number} date={pur.day(r.date)}>
        <Facts items={[
          [say("gr.order"), <a key="o" href={hrefOf("purchase", "orders",
            o.id)}>{o.number}</a>],
          [say("gr.supplier"), sup || "-"],
          [say("gr.date"), pur.day(r.date)],
          [say("gr.dn"), r.deliveryNote || "-"],
          [say("gr.by"), `${pur.who(r.by)}, ${pur.day(r.on)}`],
          ...(r.note === "" ? [] : [[say("gr.noteLabel"), r.note] as
            [string, string]]),
          [say("doc.related"), <span key="rel">
            {journal === undefined ? say("gr.whereNoJournal")
              : say("gr.whereJournal", { dr: journal.lines.filter((l) =>
                l.debit > 0n).map((l) => acctLabel(l.account, pur.lang))
                .join(", "), cr: acctLabel("2020", pur.lang) })}
            {pur.pay !== null && <>{" "}{say("gr.whereBills")}{" "}<a
              href={hrefOf("purchase", "bills")}>{say("tab.bills")}</a>
            </>}</span>]]} />
        <DataTable caption={say("gr.heading", { n: r.number })}
          columns={cols} rows={ls} rowKey={(l) => l.orderLineId}
          totals={{ l: say("gr.valueTotal"), v: <Explainable
            explanation={why}><Amt n={receivedValue(ls)} /></Explainable> }} />
        {stock.on && moves.length > 0 && <p className={s.note}>
          {say("gr.stockEffect", { n: moves.length })}</p>}
      </DocSheet>
      {stop === null && (
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={undo}>{say("gr.undo")}</button></div>)}
      {stop !== null && stop !== "not-yours" && r.by === pur.me && (
        <p className={s.muted}>{say(STOP_WORD[stop])}</p>)}
    </Page>
  );
}
