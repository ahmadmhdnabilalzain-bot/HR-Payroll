import { addDays, isValidIsoDate } from "@payroll/engine";
import { useState } from "react";
import { hrefOf, navigate } from "../demo/route";
import b from "../ui/button.module.css";
import { useRowLink } from "../ui/RowLink";
import { useToast } from "../ui/Toast";
import { AmountInput, crumb, Page, plainAmt, Status, Tabs, tryAmt } from
  "./Bits";
import type { Invoice, Order } from "./model";
import { handoffStop, mayException, mayHandAgain, needsReason, payBillOf }
  from "./match-handoff";
import { MatchTable, matchStatusOf } from "./match-table";
import { purchasePostings } from "./postings";
import { mayBillOn, toBill } from "./receipt-derive";
import { acctLabel } from "./receipt-explain";
import { qtyOf, qtyText } from "./receipt-qty";
import type { Pur } from "./usePur";
import { Empty } from "../ui/templates";
import { Card, SectionHeader } from "../ui/kit";
import g from "./purchase-gr.module.css";
import pc from "./purchase.module.css";
import s from "../payables/payables.module.css";

/** Bills to match (area 4): three-way match and the hand-over. */

function Off(p: { pur: Pur }) {
  return (
    <Page title={p.pur.say("inv.title")}>
      <Tabs at="bills" say={p.pur.say} />
      <Card variant="tinted" tone="attention">
        <p>{p.pur.say("inv.off")}</p></Card>
    </Page>
  );
}

type Word = "inv.entered" | "inv.handed" | "inv.handedEx";
const stateWord = (i: Invoice): Word => i.state === "entered"
  ? "inv.entered" : i.exceptionReason === "" ? "inv.handed"
    : "inv.handedEx";

function InvoiceRow(p: { pur: Pur; i: Invoice }) {
  const { pur, i } = p;
  const o = pur.p.orders.find((x) => x.id === i.orderId);
  const href = hrefOf("purchase", "bills", i.id);
  const row = useRowLink({ href });
  const st = i.state === "entered" ? matchStatusOf(pur, i) : null;
  return (
    <li {...row} className={row.className}>
      <Card variant="flat" pad="sm" container><div className={s.rowMain}>
        <a href={href}><strong>{i.number}</strong></a>
        <span>{pur.say("inv.refOf", { ref: i.supplierRef })}</span>
        <span>{o?.number ?? ""} {o === undefined ? ""
          : pur.supplier(o.supplierId)}</span>
        <span className={s.muted}>{pur.say("inv.dates", {
          issued: pur.day(i.issueDate), due: pur.day(i.dueDate) })}</span>
      </div>
      <div className={s.rowSide}>
        <Status state={i.state === "entered" ? "draft" : "booked"}
          word={pur.say(stateWord(i))} />
        {st !== null && <span className={s.muted}>
          {pur.say(`inv.st.${st}`)}</span>}
      </div></Card>
    </li>
  );
}

function ToBillRow(p: { pur: Pur; o: Order }) {
  const { pur, o } = p;
  const href = pur.can.match ? hrefOf("purchase", "bills", "new", o.id)
    : hrefOf("purchase", "orders", o.id);
  const row = useRowLink({ href });
  return (
    <li {...row} className={row.className}>
      <Card variant="flat" pad="sm" container><div className={s.rowMain}>
        <strong>{o.number}</strong>
        <span>{pur.supplier(o.supplierId)}</span>
        <span className={s.muted}>{pur.say("inv.receivedNotBilled")}</span>
      </div>
      <div className={s.rowSide}>
        <a className={`${b.btn} ${pur.can.match ? b.primary : b.quiet}`}
          href={href}>{pur.say(pur.can.match ? "inv.enter"
            : "gr.openOrder")}</a>
      </div></Card>
    </li>
  );
}

const FILTERS = ["all", "entered", "handed", "exception"] as const;
type Filter = (typeof FILTERS)[number];

/** `#/purchase/bills`: bills entered here, and orders to bill. */
export function MatchList(p: { pur: Pur }) {
  const { pur } = p;
  const { say } = pur;
  const [filter, setFilter] = useState<Filter>("all");
  const [q, setQ] = useState("");
  if (pur.pay === null) return <Off pur={pur} />;
  const pay = pur.pay;
  const ready = pur.p.orders.filter((o) => mayBillOn(o) &&
    Object.values(toBill(pur.p, o, pay)).some((n) => n > 0));
  const needle = q.trim().toLowerCase();
  const rows = [...pur.p.invoices].reverse().filter((i) => {
    if (filter === "entered" && i.state !== "entered") return false;
    if (filter === "handed" && i.state !== "handed-off") return false;
    if (filter === "exception" && i.exceptionReason === "") return false;
    if (needle === "") return true;
    const o = pur.p.orders.find((x) => x.id === i.orderId);
    return [i.number, i.supplierRef, o?.number ?? "",
      o === undefined ? "" : pur.supplier(o.supplierId)]
      .some((t) => t.toLowerCase().includes(needle));
  });
  return (
    <Page title={say("inv.title")}>
      <Tabs at="bills" say={say} />
      <p className={s.muted}>{say("inv.intro")}</p>
      <Card as="section" labelledBy="inv-ready" container>
        <SectionHeader id="inv-ready" title={say("inv.ready")} />
        {ready.length === 0 && <Empty compact title={say("inv.noneReady")} />}
        <ul className={pc.rows}>
          {ready.map((o) => <ToBillRow key={o.id} pur={pur} o={o} />)}
        </ul>
      </Card>
      <Card as="section" labelledBy="inv-all" container>
        <SectionHeader id="inv-all" title={say("inv.all")} />
      <div className={`${b.seg} ${b.segWrap}`} role="group"
        aria-label={say("inv.filter")}>
        {FILTERS.map((f) => (
          <button key={f} type="button" aria-pressed={filter === f}
            className={b.segItem}
            onClick={() => setFilter(f)}>{say(`inv.f.${f}`)}</button>))}
      </div>
      <div className={g.filters}>
        <label className={s.field}>{say("gr.search")}
          <input type="search" value={q}
            onChange={(e) => setQ(e.target.value)} /></label>
      </div>
      {pur.p.invoices.length === 0 && <Empty compact title={say("inv.none")} />}
      {pur.p.invoices.length > 0 && rows.length === 0 && (
        <Empty compact title={say("gr.noMatch")} />)}
        <ul className={pc.rows}>
          {rows.map((i) => <InvoiceRow key={i.id} pur={pur} i={i} />)}
        </ul>
      </Card>
    </Page>
  );
}

/** The bill form, new or an entered one being changed. */
function InvoiceEditor(p: { pur: Pur; o: Order; base?: Invoice;
  onDone?: () => void }) {
  const { pur, o, base } = p;
  const { say } = pur;
  const toast = useToast();
  const left = toBill(pur.p, o, pur.pay);
  const [ref, setRef] = useState(base?.supplierRef ?? "");
  const [issue, setIssue] = useState(base?.issueDate ?? pur.today);
  const [due, setDue] = useState(base?.dueDate ??
    addDays(pur.today, o.terms.payDays));
  const [qty, setQty] = useState<Record<string, string>>(() =>
    Object.fromEntries(o.lines.map((l) => {
      const was = base?.lines.find((x) => x.orderLineId === l.id);
      return [l.id, qtyText(was?.qtyMilli ?? left[l.id] ?? 0)];
    })));
  const [unit, setUnit] = useState<Record<string, string>>(() =>
    Object.fromEntries(o.lines.map((l) => [l.id, plainAmt(base?.lines
      .find((x) => x.orderLineId === l.id)?.unitFils ?? l.unitFils)])));
  const [tried, setTried] = useState(false);
  const read = o.lines.map((l) => ({ l, n: qtyOf(qty[l.id] ?? ""),
    u: tryAmt(unit[l.id] ?? "") }));
  const lines = read.filter((x) => x.n !== null && x.n > 0 &&
    x.u !== null).map((x) => ({ orderLineId: x.l.id, qtyMilli: x.n!,
    unitFils: x.u! }));
  const draft: Invoice = { id: base?.id ?? "draft", number: base?.number ??
    "", orderId: o.id, supplierRef: ref, issueDate: issue, dueDate: due,
  lines, state: "entered", exceptionReason: "", billId: null,
  by: pur.me, on: pur.today, handedBy: null, handedOn: null };
  const problems = [
    ...(ref.trim() === "" ? [say("inv.errRef")] : []),
    ...(!isValidIsoDate(issue) || issue > pur.today
      ? [say("inv.errIssue")] : []),
    ...(!isValidIsoDate(due) || due < issue ? [say("inv.errDue")] : []),
    ...read.filter((x) => x.n === null || x.u === null).map((x) =>
      say("inv.errLine", { what: x.l.description })),
    ...(lines.length === 0 ? [say("inv.errNone")] : []),
  ];
  const save = (): void => {
    setTried(true);
    if (problems.length > 0) return;
    const id = base?.id ?? `pi-${pur.p.next.invoice}`;
    pur.act({ type: "pur-inv-save", id: base?.id ?? "", orderId: o.id,
      supplierRef: ref, issueDate: issue, dueDate: due, lines, by: pur.me,
      on: pur.today });
    toast.show(say("inv.saved"));
    if (p.onDone !== undefined) p.onDone();
    else navigate("purchase", "bills", id);
  };
  return (
    <>
      <Card container><div className={s.form}>
        <label className={s.field}>{say("inv.ref")}
          <input value={ref} maxLength={80}
            onChange={(e) => setRef(e.target.value)} /></label>
        <label className={s.field}>{say("inv.issued")}
          <input type="date" value={issue} max={pur.today}
            onChange={(e) => setIssue(e.target.value)} /></label>
        <label className={s.field}>{say("inv.due")}
          <input type="date" value={due} min={issue}
            onChange={(e) => setDue(e.target.value)} /></label>
      </div></Card>
      <Card container><div className={s.scroll}>
        <table className={s.table}>
          <thead><tr><th>{say("inv.line")}</th>
            <th className={s.num}>{say("inv.left")}</th>
            <th>{say("inv.now")}</th><th>{say("inv.billPrice")}</th>
          </tr></thead>
          <tbody>
            {o.lines.map((l) => (
              <tr key={l.id}><td>{l.description}</td>
                <td className={s.num}>{qtyText(left[l.id] ?? 0)}</td>
                <td><input className={g.qty} inputMode="decimal" dir="ltr"
                  aria-label={say("inv.nowOf", { what: l.description })}
                  value={qty[l.id] ?? ""} onChange={(e) => setQty({ ...qty,
                    [l.id]: e.target.value })} /></td>
                <td><AmountInput label={say("inv.priceOf", {
                  what: l.description })} value={unit[l.id] ?? ""}
                onChange={(v) => setUnit({ ...unit, [l.id]: v })} /></td>
              </tr>))}
          </tbody>
        </table>
      </div></Card>
      <Card as="section" labelledBy="inv-three-new" container>
        <SectionHeader id="inv-three-new" title={say("inv.three")} />
        <MatchTable pur={pur} inv={draft} />
      </Card>
      <div className={s.form}>
        {tried && problems.length > 0 && (
          <ul className={s.checks} role="alert">
            {problems.map((x) => <li key={x}>{x}</li>)}</ul>)}
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={save}>{say("inv.save")}</button>
          {p.onDone !== undefined
            ? <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={p.onDone}>{say("cancel")}</button>
            : <a className={`${b.btn} ${b.quiet}`}
              href={hrefOf("purchase", "bills")}>{say("cancel")}</a>}
        </div>
      </div>
    </>
  );
}

/** `#/purchase/bills/new/<orderId>`: enter the supplier's bill. */
export function MatchForm(p: { pur: Pur; orderId: string }) {
  const { pur } = p;
  const { say } = pur;
  if (pur.pay === null) return <Off pur={pur} />;
  const o = pur.p.orders.find((x) => x.id === p.orderId);
  if (o === undefined) {
    return <Page title={say("inv.formTitle")}><Tabs at="bills" say={say} />
      <p className={s.error}>{say("gr.orderGone")}</p></Page>;
  }
  const head = say("inv.formHeading", { n: o.number });
  if (!pur.can.match || !mayBillOn(o)) {
    return <Page title={head}><Tabs at="bills" say={say} />
      {crumb(pur, "inv.back", ["bills"])}
      <Card variant="tinted" tone="attention">
        <p>{say(pur.can.match ? "inv.orderNotOpen"
          : "inv.cannotMatch")}</p></Card></Page>;
  }
  return (
    <Page title={head}>
      <Tabs at="bills" say={say} />
      {crumb(pur, "inv.back", ["bills"])}
      <p className={s.muted}>{say("inv.formIntro", {
        sup: pur.supplier(o.supplierId) })}</p>
      <InvoiceEditor pur={pur} o={o} />
    </Page>
  );
}

const STOP: Record<string, "inv.stopSeat" | "inv.stopOrder" |
  "inv.stopEx"> = { seat: "inv.stopSeat", order: "inv.stopOrder",
  "exception-seat": "inv.stopEx" };

/** `#/purchase/bills/<id>`: one bill, its match, the hand-over. */
export function MatchPage(p: { pur: Pur; id: string }) {
  const { pur } = p;
  const { say } = pur;
  const toast = useToast();
  const [edit, setEdit] = useState(false);
  const [why, setWhy] = useState("");
  if (pur.pay === null) return <Off pur={pur} />;
  const pay = pur.pay;
  const i = pur.p.invoices.find((x) => x.id === p.id);
  const o = i === undefined ? undefined
    : pur.p.orders.find((x) => x.id === i.orderId);
  if (i === undefined || o === undefined) {
    return <Page title={say("inv.title")}><Tabs at="bills" say={say} />
      {crumb(pur, "inv.back", ["bills"])}
      <p className={s.error}>{say("inv.gone")}</p></Page>;
  }
  const head = say("inv.heading", { n: i.number });
  const mine = i.by === pur.me;
  if (edit && i.state === "entered" && mine) {
    return <Page title={head}><Tabs at="bills" say={say} />
      <InvoiceEditor pur={pur} o={o} base={i}
        onDone={() => setEdit(false)} /></Page>;
  }
  const bill = payBillOf(i, pay);
  const again = mayHandAgain(i, pay);
  const ex = again && needsReason(pur.p, i, pay);
  const stop = again ? handoffStop(pur.p, i, pay, pur.seat, ex ? why
    : "") : null;
  const blocked = stop !== null && stop !== "no-reason";
  const journal = purchasePostings(pur.state, "S").find((j) =>
    j.id === `auto:purchase:clear:${i.id}`);
  const hand = (): void => {
    pur.act({ type: "pur-inv-handoff", id: i.id, exceptionReason: why,
      by: pur.me, on: pur.today });
    toast.show(say("inv.handedToast"));
  };
  return (
    <Page title={head}>
      <Tabs at="bills" say={say} />
      {crumb(pur, "inv.back", ["bills"])}
      <div className={s.actions}>
        <Status state={i.state === "entered" ? "draft" : "booked"}
          word={say(stateWord(i))} />
      </div>
      <Card variant="flat" container>
      <ul className={s.where}>
        <li><strong>{say("inv.ref")}</strong> {i.supplierRef}</li>
        <li><strong>{say("gr.order")}</strong> <a href={hrefOf("purchase",
          "orders", o.id)}>{o.number}</a></li>
        <li><strong>{say("gr.supplier")}</strong> {pur.supplier(
          o.supplierId) || "-"}</li>
        <li><strong>{say("inv.issued")}</strong> {pur.day(i.issueDate)}</li>
        <li><strong>{say("inv.due")}</strong> {pur.day(i.dueDate)}</li>
        <li><strong>{say("inv.enteredBy")}</strong> {pur.who(i.by)},{" "}
          {pur.day(i.on)}</li>
        {i.handedBy !== null && <li><strong>{say("inv.handedBy")}</strong>
          {" "}{pur.who(i.handedBy)}, {pur.day(i.handedOn)}</li>}
        {i.exceptionReason !== "" && <li><strong>{say("inv.exReason")}
        </strong> {i.exceptionReason}</li>}
      </ul>
      </Card>
      {i.state === "handed-off" && i.billId !== null && (
        <Card variant="tinted" tone="info"><p>{say("inv.payNow", {
          st: bill === undefined ? say("inv.payGone")
            : say(`inv.ps.${bill.state}`) })}{" "}
          <a href={hrefOf("payables", "bills", i.billId)}>
            {say("inv.openPay")}</a></p></Card>)}
      <Card as="section" labelledBy="inv-three" container>
        <SectionHeader id="inv-three" title={say("inv.three")} />
        <MatchTable pur={pur} inv={i} />
      </Card>
      {i.state === "entered" && mine && pur.can.match && (
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => setEdit(true)}>{say("inv.edit")}</button>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => {
              pur.act({ type: "pur-inv-delete", id: i.id, by: pur.me });
              toast.show(say("inv.deleted"));
              navigate("purchase", "bills");
            }}>{say("inv.delete")}</button>
        </div>)}
      {again && pur.can.match && (
        <Card container><div className={s.form}>
          <p className={s.muted}>{say(i.state === "entered" ? "inv.handNote"
            : "inv.handAgain")}</p>
          {ex && mayException(pur.seat) && (
            <label className={s.field}>{say("inv.exAsk")}
              <input value={why} maxLength={300}
                onChange={(e) => setWhy(e.target.value)} /></label>)}
          {blocked && <p className={g.problem}>{say(STOP[stop] ??
            "inv.stopOrder")}</p>}
          <div className={s.actions}>
            <button type="button" className={`${b.btn} ${b.primary}`}
              disabled={stop !== null} onClick={hand}>
              {say(ex ? "inv.handEx" : "inv.hand")}</button>
          </div>
        </div></Card>)}
      <Card as="section" labelledBy="inv-where" container>
      <SectionHeader id="inv-where" title={say("gr.where")} />
      <ul className={s.where}>
        <li>{say("inv.whereList")} <a href={hrefOf("purchase", "bills")}>
          {say("tab.bills")}</a></li>
        <li>{say("gr.whereOrder")} <a href={hrefOf("purchase", "orders",
          o.id)}>{o.number}</a></li>
        {i.billId !== null && <li>{say("inv.wherePay")} <a href={hrefOf(
          "payables", "bills", i.billId)}>{say("inv.openPay")}</a></li>}
        <li>{journal === undefined ? say("inv.whereNoClear")
          : say("inv.whereClear", { dr: acctLabel("2020", pur.lang),
            cr: journal.lines.filter((l) => l.credit > 0n).map((l) =>
              acctLabel(l.account, pur.lang)).join(", ") })}</li>
      </ul>
      </Card>
    </Page>
  );
}
