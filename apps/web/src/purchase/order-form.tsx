import { useState } from "react";
import { hrefOf, navigate } from "../demo/route";
import { EXPENSE_ACCOUNTS, TAX_CODE_NAMES } from "../payables/chart";
import { newKey } from "../payables/util";
import b from "../ui/button.module.css";
import { Card, SectionHeader } from "../ui/kit";
import { useToast } from "../ui/Toast";
import { AmountInput, Amt, crumb, Page, plainAmt, Tabs, tryAmt } from
  "./Bits";
import { orderAmounts } from "./derive";
import { MAX_LINES } from "./helpers";
import { PO_TAX_CODES, type Order, type PoTaxCode } from "./model";
import { prefillOf } from "./order-from";
import { tryPo } from "./po-act";
import { qtyText, tryDays, tryQty } from "./po-util";
import { floorOf, makerOf, touched, type OrderInput, type PoLineInput }
  from "./reduce-po";
import { stockPort } from "./ports";
import type { Pur } from "./usePur";
import type { WordKey } from "./words";
import s from "../payables/payables.module.css";

interface LineText { key: string; id: string; description: string;
  qty: string; unit: string; taxCode: PoTaxCode; account: string;
  itemId: string }

const blank = (): LineText => ({ key: newKey(), id: "", description: "",
  qty: "", unit: "", taxCode: "SR", account: "", itemId: "" });

const textOf = (l: PoLineInput): LineText => ({ key: newKey(), id: l.id,
  description: l.description, qty: l.qtyMilli === 0 ? ""
    : qtyText(l.qtyMilli), unit: plainAmt(l.unitFils), taxCode: l.taxCode,
  account: l.account, itemId: l.itemId ?? "" });

const inputOf = (o: Order): OrderInput => ({ id: o.id,
  supplierId: o.supplierId, costCentre: o.costCentre, reqId: o.reqId,
  rfqId: o.rfqId, lines: o.lines.map((l) => ({ ...l })), terms: o.terms });

type Problem = [WordKey, Record<string, string | number>];

/** `#/purchase/orders/new[/from/<src>]` and `/<id>/edit`: a draft. */
export function OrderForm(p: { pur: Pur; id: string; from?: string }) {
  const { pur } = p;
  const { say } = pur;
  const base = p.id === "" ? undefined
    : pur.p.orders.find((x) => x.id === p.id);
  const pre = p.from === undefined ? null : prefillOf(pur.p, p.from);
  if (!pur.can.buy) {
    return <Page title={say("po.title")}><Tabs at="orders" say={say} />
      <p className={s.muted}>{say("po.onlyBuyer")}</p></Page>;
  }
  if (p.id !== "" && (base === undefined || base.state !== "draft" ||
    makerOf(base) !== pur.me)) {
    return <Page title={say("po.title")}><Tabs at="orders" say={say} />
      {crumb(pur, "po.back", ["orders"])}
      <p className={s.muted}>{say(base === undefined ? "po.gone"
        : "po.form.notYours")}</p></Page>;
  }
  const start: OrderInput | null = base !== undefined ? inputOf(base)
    : pre?.input ?? null;
  return <Form pur={pur} base={base} start={start}
    fromWord={pre === null ? (p.from === undefined ? null : "gone")
      : pre.kind === "req" ? say("po.form.fromReq", { n: pre.number })
        : say("po.form.fromRfq", { n: pre.number })} />;
}

function Form(p: { pur: Pur; base: Order | undefined;
  start: OrderInput | null; fromWord: string | null }) {
  const { pur, base, start } = p;
  const { say } = pur;
  const toast = useToast();
  const stock = stockPort();
  const [f, setF] = useState({ supplierId: start?.supplierId ?? "",
    costCentre: start?.costCentre ?? "",
    payDays: String(start?.terms.payDays ?? 30),
    deliveryDate: start?.terms.deliveryDate ?? "",
    deliverTo: start?.terms.deliverTo ?? "",
    notes: start?.terms.notes ?? "" });
  const [lines, setLines] = useState<LineText[]>(start === null ||
    start.lines.length === 0 ? [blank()] : start.lines.map(textOf));
  const [problems, setProblems] = useState<Problem[]>([]);
  const floor = base === undefined ? {} : floorOf(pur.p, base.id);
  const lockSup = base !== undefined && touched(pur.p, base.id);
  const setLine = (key: string, patch: Partial<LineText>): void =>
    setLines(lines.map((l) => l.key === key ? { ...l, ...patch } : l));

  const check = (): { input: OrderInput; bad: Problem[] } => {
    const bad: Problem[] = [];
    if (f.supplierId === "") bad.push(["po.err.supplier", {}]);
    if (f.costCentre === "") bad.push(["po.err.centre", {}]);
    const payDays = tryDays(f.payDays);
    if (payDays === null || payDays > 365) bad.push(["po.err.payDays", {}]);
    if (lines.length === 0 || lines.length > MAX_LINES) {
      bad.push(["po.err.lines", { max: MAX_LINES }]);
    }
    const out: PoLineInput[] = lines.map((l, i) => {
      const n = i + 1;
      const qty = tryQty(l.qty);
      const unit = tryAmt(l.unit);
      if (l.description.trim() === "") bad.push(["po.err.desc", { n }]);
      if (qty === null || qty === 0) bad.push(["po.err.qty", { n }]);
      if (unit === null) bad.push(["po.err.unit", { n }]);
      if (l.account === "") bad.push(["po.err.account", { n }]);
      const min = floor[l.id] ?? 0;
      if (qty !== null && qty < min) {
        bad.push(["po.err.floor", { n, q: qtyText(min) }]);
      }
      return { id: l.id, description: l.description, qtyMilli: qty ?? 0,
        unitFils: unit ?? 0, taxCode: l.taxCode, account: l.account,
        itemId: stock.on && l.itemId.trim() !== "" ? l.itemId.trim()
          : null };
    });
    return { bad, input: { id: base?.id ?? "", supplierId: f.supplierId,
      costCentre: f.costCentre, reqId: start?.reqId ?? null,
      rfqId: start?.rfqId ?? null, lines: out, terms: {
        payDays: payDays ?? 0, deliveryDate: f.deliveryDate,
        deliverTo: f.deliverTo, notes: f.notes } } };
  };
  const { input } = check();
  let totals: { net: number; vat: number; gross: number } | null = null;
  try {
    // The maths reads the lines and the date only.
    totals = orderAmounts({ on: base?.on ?? pur.today,
      lines: input.lines.filter((l) => l.qtyMilli > 0).map((l, i) =>
        ({ ...l, id: l.id || `n${i}` })) } as Order);
  } catch {
    totals = null;
  }
  const save = (): void => {
    const r = check();
    setProblems(r.bad);
    if (r.bad.length > 0) return;
    const target = base?.id ?? `po-${pur.p.next.order}`;
    const ok = tryPo(pur, { type: "pur-po-save", order: r.input,
      by: pur.me, on: pur.today });
    if (!ok) { setProblems([["po.err.refused", {}]]); return; }
    toast.show(say("po.t.saved"));
    navigate("purchase", "orders", target);
  };
  const sups = pur.pay?.suppliers ?? [];
  return (
    <Page title={base === undefined ? say("po.form.new")
      : say("po.form.edit", { n: base.number, v: base.version })}>
      <Tabs at="orders" say={say} />
      {crumb(pur, "po.back", ["orders"])}
      <p className={s.muted}>{say("po.form.intro")}</p>
      {p.fromWord !== null && <Card variant="tinted" tone="info">
        <p>{p.fromWord === "gone" ? say("po.form.fromGone")
          : p.fromWord}</p></Card>}
      <Card container><form className={s.form} onSubmit={(e) => {
        e.preventDefault(); save(); }}>
        <div className={s.grid2}>
          <label className={s.field}>{say("po.supplier")}
            <select value={f.supplierId} disabled={lockSup}
              onChange={(e) => setF({ ...f, supplierId: e.target.value })}>
              <option value="">{say("po.form.pick")}</option>
              {sups.map((x) => <option key={x.id} value={x.id}>
                {pur.lang === "ar" && x.nameAr !== "" ? x.nameAr : x.name}
              </option>)}
            </select></label>
          <label className={s.field}>{say("po.centre")}
            <select value={f.costCentre} onChange={(e) =>
              setF({ ...f, costCentre: e.target.value })}>
              <option value="">{say("po.form.pick")}</option>
              {pur.centres.map((c) => <option key={c.id} value={c.id}>
                {c.id}: {c.name}</option>)}
            </select></label>
        </div>
        {lockSup ? <p className={s.muted}>{say("po.form.lockedSupplier")}</p>
          : <p className={s.muted}><a href={hrefOf("payables", "suppliers",
            "new")}>{say("po.form.addSupplier")}</a></p>}
        <SectionHeader title={say("po.form.lines")} />
        {lines.map((l, i) => {
          const min = floor[l.id] ?? 0;
          return (
            <Card key={l.key} variant="flat" container>
              <div className={s.lineGrid}>
                <label className={s.field}>{say("po.form.desc",
                  { n: i + 1 })}
                  <input value={l.description} onChange={(e) =>
                    setLine(l.key, { description: e.target.value })} />
                </label>
                <label className={s.field}>{say("po.form.qty")}
                  <input value={l.qty} inputMode="decimal" dir="ltr"
                    onChange={(e) => setLine(l.key, { qty: e.target.value })}
                  /></label>
                <AmountInput label={say("po.form.unit")} value={l.unit}
                  onChange={(v) => setLine(l.key, { unit: v })} />
              </div>
              <div className={s.grid2}>
                <label className={s.field}>{say("po.form.account")}
                  <select value={l.account} disabled={min > 0}
                    onChange={(e) => setLine(l.key,
                      { account: e.target.value })}>
                    <option value="">{say("po.form.pick")}</option>
                    {EXPENSE_ACCOUNTS.map((a) => <option key={a.code}
                      value={a.code}>{a.code}: {a[pur.lang]}</option>)}
                  </select></label>
                <label className={s.field}>{say("po.form.tax")}
                  <select value={l.taxCode} disabled={min > 0}
                    onChange={(e) => setLine(l.key,
                      { taxCode: e.target.value as PoTaxCode })}>
                    {PO_TAX_CODES.map((c) => <option key={c} value={c}>
                      {c} {TAX_CODE_NAMES[c][pur.lang]}</option>)}
                  </select></label>
                {stock.on && <label className={s.field}>
                  {say("po.form.item")}
                  <input value={l.itemId} disabled={min > 0}
                    onChange={(e) => setLine(l.key,
                      { itemId: e.target.value })} /></label>}
              </div>
              {min > 0 ? <p className={s.muted}>{say("po.form.lockedLine",
                { q: qtyText(min) })}</p> : lines.length > 1 && (
                <div className={s.actions}>
                  <button type="button" className={`${b.btn} ${b.quiet}`}
                    onClick={() => setLines(lines.filter((x) =>
                      x.key !== l.key))}>{say("po.form.removeLine")}</button>
                </div>)}
            </Card>);
        })}
        {lines.length < MAX_LINES && <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => setLines([...lines, blank()])}>
            {say("po.form.addLine")}</button></div>}
        <Card as="section" labelledBy="pof-terms" container>
        <SectionHeader id="pof-terms" title={say("po.terms")} />
        <div className={s.grid2}>
          <label className={s.field}>{say("po.form.payDays")}
            <input value={f.payDays} inputMode="numeric" dir="ltr"
              onChange={(e) => setF({ ...f, payDays: e.target.value })} />
          </label>
          <label className={s.field}>{say("po.form.delivery")}
            <input type="date" value={f.deliveryDate} onChange={(e) =>
              setF({ ...f, deliveryDate: e.target.value })} /></label>
          <label className={s.field}>{say("po.form.deliverTo")}
            <input value={f.deliverTo} onChange={(e) =>
              setF({ ...f, deliverTo: e.target.value })} /></label>
          <label className={s.field}>{say("po.form.notes")}
            <textarea value={f.notes} onChange={(e) =>
              setF({ ...f, notes: e.target.value })} /></label>
        </div>
        </Card>
        {totals !== null && <Card variant="flat" informational>
        <ul className={s.where}>
          <li><strong>{say("po.net")}</strong><Amt n={totals.net} /></li>
          <li><strong>{say("po.vat")}</strong><Amt n={totals.vat} /></li>
          <li><strong>{say("po.gross")}</strong><Amt n={totals.gross} /></li>
        </ul></Card>}
        <p className={s.muted}>{say("po.totalsNote")}</p>
        {problems.length > 0 && <ul className={s.error} role="alert">
          {problems.map(([k, v], i) => <li key={i}>{say(k, v)}</li>)}</ul>}
        <div className={s.actions}>
          <button type="submit" className={`${b.btn} ${b.primary}`}>
            {say("po.form.save")}</button>
          <a className={`${b.btn} ${b.quiet}`} href={base === undefined
            ? hrefOf("purchase", "orders")
            : hrefOf("purchase", "orders", base.id)}>{say("cancel")}</a>
        </div>
      </form></Card>
    </Page>
  );
}
