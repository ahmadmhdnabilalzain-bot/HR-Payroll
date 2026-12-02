import { useState } from "react";
import { Explainable } from "../components/explain/Explain";
import { hrefOf } from "../demo/route";
import { Card, SectionHeader } from "../ui/kit";
import b from "../ui/button.module.css";
import { Amt, Err, Page, Tabs } from "./Bits";
import { priceCart, type CartLineIn } from "./build";
import { totalExplain, vatExplain } from "./explain";
import { MAX_QTY, type Product, type Signoff } from "./model";
import { planSale, type SaleIn } from "./plan";
import { stockPort } from "./ports";
import { Receipt } from "./Receipt";
import { limitOf, withinLimit } from "./rules";
import { OpenShift } from "./Shifts";
import type { Pos } from "./usePos";
import { plainAmt, tryAmt, tryPct } from "./util";
import { openShift, saleOf } from "./world";
import s from "./pos.module.css";

interface CartLine { productId: string; qty: number; pct: string }

/** A signed, unused sign-off of mine that covers this discount. */
function findSignoff(list: readonly Signoff[], me: string,
  kind: "line" | "sale", pct: number, taken: readonly string[]):
  Signoff | undefined {
  return list.find((x) => x.status === "signed" && x.usedBy === "" &&
    x.requestedBy === me && x.kind === kind && x.pct >= pct &&
    !taken.includes(x.id));
}

/** The till's working state: kept by the view, so the basket survives a
 * visit to another page of the module (to see a sign-off, say). */
export function useTillState(): TillState {
  const [cart, setCart] = useState<CartLine[]>([]);
  const [salePct, setSalePct] = useState("");
  const [reason, setReason] = useState("");
  const [query, setQuery] = useState("");
  const [code, setCode] = useState("");
  const [note, setNote] = useState("");
  const [cash, setCash] = useState("");
  const [card, setCard] = useState("");
  const [given, setGiven] = useState("");
  const [err, setErr] = useState("");
  const [done, setDone] = useState("");
  return { cart, setCart, salePct, setSalePct, reason, setReason, query,
    setQuery, code, setCode, note, setNote, cash, setCash, card, setCard,
    given, setGiven, err, setErr, done, setDone };
}

/** `#/pos/till`: the checkout. Needs an open shift. */
export function Till(p: { pos: Pos; t: TillState }) {
  const { pos, t } = p;
  const { say, w } = pos;
  const sh = openShift(w);
  const body = sh === undefined ? <NoShift pos={pos} />
    : <Selling pos={pos} state={t} />;
  return (
    <Page title={say("till.title")}>
      <Tabs at="till" say={say} office={pos.canPrice} />
      <Queue pos={pos} />
      {body}
    </Page>
  );
}

function NoShift(p: { pos: Pos }) {
  const { say } = p.pos;
  return (
    <Card as="section" pad="md" container labelledBy="noshift">
      <SectionHeader id="noshift" level={2} title={say("till.noShift")} />
      <p className={s.muted}>{say("till.noShiftBody")}</p>
      <OpenShift pos={p.pos} />
    </Card>
  );
}

/** The offline toggle and the queue label: demo only, nothing is sent. */
function Queue(p: { pos: Pos }) {
  const { pos } = p;
  const { say, w } = pos;
  const queued = w.sales.filter((x) => x.sync === "queued");
  return (
    <Card as="section" pad="sm" container className={s.queue}
      ariaLabel={say("q.label")}>
      <button type="button" aria-pressed={w.offline}
        className={`${b.btn} ${w.offline ? b.primary : b.quiet}`}
        onClick={() => pos.act({ type: "pos-offline", offline: !w.offline,
          by: pos.me, day: pos.today })}>{say("q.toggle")}</button>
      {w.offline && <span role="status">{say("q.offlineOn")}</span>}
      {queued.length > 0 && <>
        <span role="status">{say("q.waiting", { n: queued.length })}</span>
        <button type="button" className={`${b.btn} ${b.quiet}`}
          onClick={() => pos.act({ type: "pos-sync", by: pos.me,
            on: pos.today })}>{say("q.sync")}</button></>}
      <span className={s.muted}>{say("q.honest")}</span>
    </Card>
  );
}

export interface TillState {
  cart: CartLine[]; setCart: (c: CartLine[]) => void;
  salePct: string; setSalePct: (v: string) => void;
  reason: string; setReason: (v: string) => void;
  query: string; setQuery: (v: string) => void;
  code: string; setCode: (v: string) => void;
  note: string; setNote: (v: string) => void;
  cash: string; setCash: (v: string) => void;
  card: string; setCard: (v: string) => void;
  given: string; setGiven: (v: string) => void;
  err: string; setErr: (v: string) => void;
  done: string; setDone: (v: string) => void;
}

function Selling(p: { pos: Pos; state: TillState }) {
  const { pos, state: t } = p;
  const { say, w } = pos;
  const finished = t.done === "" ? undefined : saleOf(w, t.done);
  const reset = (): void => {
    t.setCart([]); t.setSalePct(""); t.setReason(""); t.setCash("");
    t.setCard(""); t.setGiven(""); t.setErr(""); t.setNote("");
  };
  if (finished !== undefined) {
    return (
      <section>
        <p role="status" className={s.ok}>{say("till.completed",
          { no: finished.number })}</p>
        <Receipt pos={pos} sale={finished} />
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={() => { t.setDone(""); reset(); }}>
            {say("till.newSale")}</button>
          <a className={`${b.btn} ${b.quiet}`}
            href={hrefOf("pos", "returns")}>{say("till.toReturns")}</a>
        </div>
      </section>
    );
  }
  return (
    <div className={s.till}>
      <Products pos={pos} state={t} />
      <Basket pos={pos} state={t} />
    </div>
  );
}

function add(t: TillState, pr: Product): void {
  const at = t.cart.findIndex((l) => l.productId === pr.id &&
    l.pct.trim() === "");
  t.setNote("");
  t.setCart(at < 0 ? [...t.cart, { productId: pr.id, qty: 1, pct: "" }]
    : t.cart.map((l, i) => i === at
      ? { ...l, qty: Math.min(MAX_QTY, l.qty + 1) } : l));
}

function Products(p: { pos: Pos; state: TillState }) {
  const { pos, state: t } = p;
  const { say, w } = pos;
  const q = t.query.trim().toLowerCase();
  const shown = w.products.filter((x) => x.active && (q === "" ||
    [x.name, x.nameAr, x.sku, x.barcode].some((v) =>
      v.toLowerCase().includes(q))));
  const scan = (): void => {
    const c = t.code.trim();
    if (c === "") return;
    const hit = w.products.find((x) => x.active && x.barcode === c);
    if (hit === undefined) {
      t.setNote(say("till.unknown", { code: c }));
    } else {
      add(t, hit);
      t.setNote(say("till.added", { name: pos.nameOf(hit) }));
    }
    t.setCode("");
  };
  return (
    <Card as="section" pad="md" container labelledBy="prods"
      className={s.products}>
      <SectionHeader id="prods" level={2} title={say("till.products")} />
      <form className={s.scan} onSubmit={(e) => { e.preventDefault();
        scan(); }}>
        <label className={s.field}>{say("till.barcode")}
          <input value={t.code} inputMode="numeric" dir="ltr"
            autoComplete="off" onChange={(e) => t.setCode(e.target.value)}
          /></label>
        <button type="submit" className={`${b.btn} ${b.quiet}`}>
          {say("till.scan")}</button>
      </form>
      {t.note !== "" && <p role="status" className={s.note}>{t.note}</p>}
      <label className={s.field}>{say("till.search")}
        <input type="search" value={t.query}
          onChange={(e) => t.setQuery(e.target.value)} /></label>
      {shown.length === 0 && <p className={s.muted}>{say("till.noMatch")}
      </p>}
      <ul className={s.grid}>
        {shown.map((x) => {
          const free = x.stockCode === "" ? null
            : stockPort().available(pos.state, x.stockCode);
          return (
            <li key={x.id}>
              <button type="button" className={s.tile}
                onClick={() => add(t, x)}>
                <span className={s.tileName}>{pos.nameOf(x)}</span>
                <span className={s.muted}>{x.sku}</span>
                <Amt n={x.unitPrice} />
                {free !== null && <span className={s.muted}>
                  {say("till.inStock", { n: free })}</span>}
              </button>
            </li>);
        })}
      </ul>
    </Card>
  );
}

function Basket(p: { pos: Pos; state: TillState }) {
  const { pos, state: t } = p;
  const { say, w } = pos;
  const pm = new Map(w.products.map((x) => [x.id, x]));
  const limit = limitOf(w.setup, pos.seat.role);
  const taken: string[] = [];
  const lines = t.cart.map((l) => {
    const want = tryPct(l.pct);
    const okLimit = want !== null &&
      withinLimit(w.setup, pos.seat.role, "line", want);
    const so = want === null || okLimit ? undefined
      : findSignoff(w.signoffs, pos.me, "line", want, taken);
    if (so !== undefined) taken.push(so.id);
    const applied = want === null ? 0 : okLimit || so !== undefined
      ? want : 0;
    return { l, want, applied, so, over: want !== null && !okLimit &&
      so === undefined };
  });
  const sp = tryPct(t.salePct);
  const spOk = sp !== null && withinLimit(w.setup, pos.seat.role, "sale", sp);
  const spSo = sp === null || spOk ? undefined
    : findSignoff(w.signoffs, pos.me, "sale", sp, taken);
  const spApplied = sp === null ? 0 : spOk || spSo !== undefined ? sp : 0;
  const cartIn: CartLineIn[] = lines.map((x) => ({
    productId: x.l.productId, qty: x.l.qty, linePct: x.applied,
    ...(x.so === undefined ? {} : { signoffId: x.so.id }) }));
  const priced = lines.length === 0 ? null
    : priceCart(pm, cartIn, spApplied, pos.today).priced;
  const total = priced?.total ?? 0;
  const set = (i: number, f: (l: CartLine) => CartLine): void =>
    t.setCart(t.cart.map((l, k) => k === i ? f(l) : l));
  const askLine = (i: number, want: number): void => {
    const pr = pm.get(t.cart[i]!.productId)!;
    pos.act({ type: "pos-signoff-ask", kind: "line", pct: want,
      subject: pos.nameOf(pr), by: pos.me, on: pos.today });
  };
  const waiting = (kind: "line" | "sale", pct: number): boolean =>
    w.signoffs.some((x) => x.status === "waiting" && x.kind === kind &&
      x.requestedBy === pos.me && x.pct >= pct);
  const declined = (kind: "line" | "sale", pct: number): boolean =>
    w.signoffs.some((x) => x.status === "declined" && x.kind === kind &&
      x.requestedBy === pos.me && x.pct >= pct);
  const pay = (): void => {
    const c = t.cash.trim() === "" ? 0 : tryAmt(t.cash);
    const k = t.card.trim() === "" ? 0 : tryAmt(t.card);
    if (c === null || k === null) { t.setErr(say("why.pay-sum")); return; }
    const g = t.given.trim() === "" ? 0 : tryAmt(t.given);
    const payments: SaleIn["payments"] = [
      ...(c > 0 ? [{ method: "cash" as const, amount: c,
        tendered: g ?? 0 }] : []),
      ...(k > 0 ? [{ method: "card" as const, amount: k, tendered: 0 }]
        : [])];
    const a: SaleIn = { lines: cartIn, salePct: spApplied,
      ...(spSo === undefined ? {} : { saleSignoffId: spSo.id }),
      discReason: t.reason, payments, by: pos.me, on: pos.today };
    const r = planSale(w, { seat: pos.seat, log: pos.state.ledgerLog,
      host: pos.state }, a);
    if (!r.ok) { t.setErr(say(`why.${r.why}`)); return; }
    t.setErr("");
    pos.act({ type: "pos-sale", ...a });
    t.setDone(`sale-${w.sales.length + 1}`);
  };
  const cashN = tryAmt(t.cash.trim() === "" ? "0" : t.cash) ?? 0;
  const cardN = tryAmt(t.card.trim() === "" ? "0" : t.card) ?? 0;
  const left = total - cashN - cardN;
  const change = Math.max(0, (tryAmt(t.given.trim() === "" ? "0"
    : t.given) ?? 0) - cashN);
  return (
    <Card as="section" pad="md" container labelledBy="cart"
      className={s.basket}>
      <SectionHeader id="cart" level={2} title={say("till.cart")} />
      {lines.length === 0 && <p className={s.muted}>{say("till.empty")}</p>}
      <ul className={s.cart}>
        {lines.map((x, i) => {
          const pr = pm.get(x.l.productId)!;
          const lp = priced?.lines[i];
          return (
            <li key={i} className={s.cartLine}>
              <div className={s.cartHead}>
                <strong>{pos.nameOf(pr)}</strong>
                {lp !== undefined && <Amt n={lp.net} />}
              </div>
              <div className={s.qty}>
                <button type="button" className={`${b.btn} ${b.quiet}`}
                  aria-label={say("till.fewer", { name: pos.nameOf(pr) })}
                  onClick={() => set(i, (l) => ({ ...l,
                    qty: Math.max(1, l.qty - 1) }))}>−</button>
                <span aria-live="polite">{pos.num(x.l.qty)}</span>
                <button type="button" className={`${b.btn} ${b.quiet}`}
                  aria-label={say("till.more", { name: pos.nameOf(pr) })}
                  onClick={() => set(i, (l) => ({ ...l,
                    qty: Math.min(MAX_QTY, l.qty + 1) }))}>+</button>
                <label className={s.pctField}>
                  <span className="visually-hidden">{say("till.lineDisc",
                    { name: pos.nameOf(pr) })}</span>
                  <input value={x.l.pct} inputMode="numeric" dir="ltr"
                    placeholder="0%"
                    aria-label={say("till.lineDisc",
                      { name: pos.nameOf(pr) })}
                    onChange={(e) => set(i, (l) => ({ ...l,
                      pct: e.target.value }))} /></label>
                <button type="button" className={`${b.btn} ${b.quiet}`}
                  onClick={() => t.setCart(t.cart.filter((_, k) => k !== i))}>
                  {say("till.remove")}</button>
              </div>
              {x.want === null && <Err text={say("till.badPct")} />}
              {x.over && x.want !== null && <div role="alert"
                className={s.refuse}>
                <p>{say("till.overLimit", { pct: x.want,
                  limit: limit?.line ?? 0 })}</p>
                {declined("line", x.want) && !waiting("line", x.want) &&
                  <p>{say("so.declined")}</p>}
                {waiting("line", x.want) ? <p>{say("so.waiting")}</p>
                  : <button type="button" className={`${b.btn} ${b.quiet}`}
                    onClick={() => askLine(i, x.want!)}>
                    {say("so.ask")}</button>}
              </div>}
              {x.so !== undefined && <p className={s.muted}>
                {say("so.granted", { pct: x.want ?? 0 })}</p>}
            </li>);
        })}
      </ul>
      {lines.length > 0 && <>
        <div className={s.grid2}>
          <label className={s.field}>{say("till.saleDisc")}
            <input value={t.salePct} inputMode="numeric" dir="ltr"
              placeholder="0%"
              onChange={(e) => t.setSalePct(e.target.value)} /></label>
          <label className={s.field}>{say("till.discReason")}
            <input value={t.reason}
              onChange={(e) => t.setReason(e.target.value)} /></label>
        </div>
        {sp === null && <Err text={say("till.badPct")} />}
        {sp !== null && !spOk && spSo === undefined && <div role="alert"
          className={s.refuse}>
          <p>{say("till.overLimitSale", { pct: sp,
            limit: limit?.sale ?? 0 })}</p>
          {waiting("sale", sp) ? <p>{say("so.waiting")}</p>
            : <button type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => pos.act({ type: "pos-signoff-ask",
                kind: "sale", pct: sp, subject: say("till.wholeSale"),
                by: pos.me, on: pos.today })}>{say("so.ask")}</button>}
          {declined("sale", sp) && !waiting("sale", sp) &&
            <p>{say("so.declined")}</p>}
        </div>}
        {priced !== null && <ul className={s.totals}>
          <li><span>{say("t.subtotal")}</span><Amt n={priced.subtotal} />
          </li>
          <li><span>{say("t.discount")}</span>
            <Amt n={priced.lineDisc + priced.saleDisc} /></li>
          <li><span>{say("t.vat")}</span>
            <Explainable explanation={vatExplain("till", say("till.title"),
              priced, pos.today, say)}><Amt n={priced.vat} /></Explainable>
          </li>
          <li className={s.grand}><span>{say("t.total")}</span>
            <Explainable explanation={totalExplain("till",
              say("till.title"), priced, pos.today, say)}>
              <Amt n={priced.total} /></Explainable></li>
        </ul>}
        <SectionHeader level={3} title={say("pay.title")} />
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => { t.setCash(plainAmt(total)); t.setCard("");
              t.setGiven(plainAmt(total)); }}>{say("pay.cashAll")}</button>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => { t.setCard(plainAmt(total)); t.setCash(""); }}>
            {say("pay.cardAll")}</button>
          <button type="button" className={`${b.btn} ${b.quiet}`}
            onClick={() => t.setCard(plainAmt(Math.max(0, total - cashN)))}>
            {say("pay.cardRest")}</button>
        </div>
        <div className={s.grid2}>
          <label className={s.field}>{say("pay.cashAmount")}
            <input value={t.cash} inputMode="decimal" dir="ltr"
              onChange={(e) => t.setCash(e.target.value)} /></label>
          <label className={s.field}>{say("pay.given")}
            <input value={t.given} inputMode="decimal" dir="ltr"
              onChange={(e) => t.setGiven(e.target.value)} /></label>
          <label className={s.field}>{say("pay.cardAmount")}
            <input value={t.card} inputMode="decimal" dir="ltr"
              onChange={(e) => t.setCard(e.target.value)} /></label>
        </div>
        <p className={s.muted}>{say("pay.demoLabel")}</p>
        <ul className={s.totals}>
          <li><span>{say("pay.left")}</span>
            <Amt n={Math.abs(left)} /></li>
          <li><span>{say("pay.change")}</span><Amt n={change} /></li>
        </ul>
        <Err text={t.err} />
        <button type="button" className={`${b.btn} ${b.primary}`}
          onClick={pay}>{say("pay.complete")}</button>
      </>}
    </Card>
  );
}
