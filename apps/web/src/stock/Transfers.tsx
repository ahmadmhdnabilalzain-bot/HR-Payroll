import { useState } from "react";
import type { Fils } from "@payroll/engine";
import { count, Explainable, money, type Explanation, type ExplainStep }
  from "../components/explain";
import { hrefOf, navigate } from "../demo/route";
import { useLedger } from "../ledger/sources";
import b from "../ui/button.module.css";
import { LinkItem } from "../ui/RowLink";
import { useToast } from "../ui/Toast";
import { Amt, crumb, Method, Page, Tabs, WhyLine } from "./Bits";
import { DEFAULT_LOC, type Item, type Transfer } from "./model";
import { placeLabel } from "./places";
import { planXferCancel, planXferReceive, planXferSend } from "./xfer";
import { tryQty } from "./util";
import { dataText } from "./seedAr";
import type { Stock } from "./useStock";
import { freeQty, inTransit, itemOf, placeOf, positionOf, xferOf }
  from "./world";
import s from "./stock.module.css";
import type { WordKey } from "./words";
import { Empty } from "../ui/templates";

const f = (n: number): Fils => BigInt(n) as Fils;
const FILTERS = ["in-transit", "received", "cancelled", "all"] as const;
type Filter = (typeof FILTERS)[number];

/** The working behind a transfer's figures: what left, and what did not
 * arrive. Texts hold names and counts; amounts are values. */
function explainOf(st: Stock, x: Transfer, item: Item, kind:
  "units" | "value" | "short"): Explanation {
  const { say } = st;
  const total = (text: string, v: ReturnType<typeof money>): ExplainStep =>
    ({ text, op: "total", value: v });
  const units = (n: number) => count(n, say("x.units", { n }));
  const steps: ExplainStep[] = kind === "units" ? [
    { text: say("xf.x.sentQty"), op: "add", value: units(x.qty) },
    total(say("xf.x.sentQty"), units(x.qty))]
    : kind === "value" ? [
      { text: say("xf.x.sent"), op: "add", value: money(f(x.value)) },
      total(say("xf.x.sent"), money(f(x.value)))]
      : [{ text: say("xf.x.sent"), op: "add", value: money(f(x.value)) },
        { text: say("xf.x.booked"), op: "less",
          value: money(f(x.recvValue)) },
        total(say("xf.x.short"), money(f(x.shortValue)))];
  const result = steps[steps.length - 1]!.value!;
  return { id: `xfer-${kind}:${x.id}`, title: say(`xf.x.${kind}` as
    WordKey), subject: `${item.code} ${st.nameOf(item)}`,
  summary: say(`xf.x.${kind}Sum` as WordKey),
  result: { label: say(`xf.x.${kind}` as WordKey), value: result },
  inputs: [], steps, scope: say("x.scope"),
  rules: [{ text: say("x.ruleAvg"), status: "convention",
    statusLabel: null, citation: null }, { text: say("x.ruleRound"),
    status: "convention", statusLabel: null, citation: null }],
  notComputed: [say("x.notComputed")] };
}

const placeCode = (st: Stock, id: string): string =>
  placeOf(st.w, id)?.code ?? id;

function XferList(p: { st: Stock }) {
  const { st } = p;
  const { say, w } = st;
  const [f2, setF] = useState<Filter>("in-transit");
  const open = inTransit(w);
  const rows = [...w.xfers].reverse().filter((x) =>
    f2 === "all" || x.status === f2);
  const rowsOf = open.flatMap((x) => {
    const item = itemOf(w, x.itemId);
    return item === undefined ? [] : [{ item, value: x.value }];
  });
  const units = open.reduce((n, x) => n + x.qty, 0);
  const sum = open.reduce((n, x) => n + x.value, 0);
  return (
    <Page title={say("xf.title")}>
      <Tabs at="transfers" say={say} />
      <Method say={say} />
      <p className={s.muted}>{say("xf.intro")}</p>
      <p className={s.honest}>{say("xf.honest")}</p>
      <div className={s.bridge}>
        <div><strong>{say("xf.transit", { n: st.num(open.length),
          units: st.num(units) })}</strong>
        <Explainable explanation={{ id: "xfer-transit", title:
          say("xf.transitTitle"), subject: say("x.company"), summary:
          say("xf.transitSum"), result: { label: say("xf.transitTitle"),
            value: money(f(sum)) }, inputs: [], rules: [], scope:
          say("x.scope"), notComputed: [say("x.notComputed")],
        steps: [...rowsOf.map((r): ExplainStep => ({ text: `${r.item.code
        } ${st.nameOf(r.item)}`, op: "add", value: money(f(r.value)) })),
        { text: say("xf.transitTitle"), op: "total",
          value: money(f(sum)) }] }}><Amt n={sum} /></Explainable></div>
      </div>
      {st.canWork && <div className={s.actions}>
        <a className={`${b.btn} ${b.primary}`}
          href={hrefOf("stock", "transfers", "new")}>{say("xf.add")}</a>
      </div>}
      <div className={b.seg} role="group" aria-label={say("xf.filter")}>
        {FILTERS.map((k) => (
          <button key={k} type="button" aria-pressed={f2 === k}
            className={b.segItem}
            onClick={() => setF(k)}>{say(`xf.s.${k}` as WordKey)}
          </button>))}
      </div>
      {rows.length === 0 && <Empty compact title={say("xf.none")} />}
      <ul className={s.rows}>
        {rows.map((x) => {
          const item = itemOf(w, x.itemId);
          return (
            <LinkItem key={x.id} className={s.row}
              href={hrefOf("stock", "transfers", x.id)}>
              <div className={s.rowMain}>
                <strong>{say("xf.row", { n: st.num(x.qty), unit: item ===
                  undefined ? "" : st.unitOf(item.unit), item: item?.code
                  ?? "", from: placeCode(st, x.from), to: placeCode(st,
                  x.to) })}</strong>
                <span className={s.muted}>{say("xf.when", { day:
                  st.day(x.date), id: x.id.toUpperCase() })}</span>
                {x.status === "received" && x.shortValue > 0 && <span
                  className={s.flag}>{say("xf.shortFlag", { n: st.num(
                    x.qty - x.recvQty) })}</span>}
              </div>
              <div className={s.rowSide}>
                <span>{say(`xf.s.${x.status}` as WordKey)}</span>
                <Amt n={x.value} />
              </div>
            </LinkItem>);
        })}
      </ul>
    </Page>
  );
}

/** `#/stock/transfers/new[/<item>[/<from>]]`: send stock to another
 * place. Every refusal is said in words before the button. */
function SendForm(p: { st: Stock; itemId?: string; from?: string }) {
  const { st } = p;
  const { say, w, lang } = st;
  const toast = useToast();
  const from0 = p.from !== undefined && placeOf(w, p.from) !== undefined
    ? p.from : DEFAULT_LOC;
  const [v, setV] = useState({ itemId: p.itemId !== undefined &&
    itemOf(w, p.itemId) !== undefined ? p.itemId : w.items[0]?.id ?? "",
  from: from0, to: w.places.find((x) => x.id !== from0)?.id ?? "",
  qty: "", date: st.today, note: "" });
  const set = (patch: Partial<typeof v>): void => setV({ ...v, ...patch });
  const act = { type: "stk-xfer-send" as const, itemId: v.itemId,
    qty: tryQty(v.qty) ?? 0, from: v.from, to: v.to, date: v.date,
    note: v.note, by: st.me, on: st.today };
  const stock = st.state.stock;
  const plan = planXferSend(stock, st.state.ledgerLog, act);
  const item = itemOf(w, v.itemId);
  const unit = item === undefined ? "" : st.unitOf(item.unit);
  const free = freeQty(w, v.itemId, st.today, v.from);
  const touched = v.qty !== "" || v.note !== "";
  const places = w.places.map((x) => <option key={x.id} value={x.id}>
    {placeLabel(x, lang)}</option>);
  return (
    <Page title={say("xf.new")}>
      <Tabs at="transfers" say={say} />
      <Method say={say} />
      {crumb(st, "xf.back", ["transfers"])}
      <p className={s.muted}>{say("xf.honest")}</p>
      <form className={s.form} onSubmit={(e) => { e.preventDefault();
        if (!plan.ok) return;
        st.act(act);
        toast.show(say("xf.sent"));
        navigate("stock", "transfers", `xfer-${stock.next.xfer}`);
      }}>
        <label className={s.field}>{say("form.item")}
          <select value={v.itemId} onChange={(e) =>
            set({ itemId: e.target.value })}>
            {w.items.map((i) => <option key={i.id} value={i.id}>
              {i.code} {st.nameOf(i)}</option>)}
          </select></label>
        <label className={s.field}>{say("xf.f.from")}
          <select value={v.from} onChange={(e) =>
            set({ from: e.target.value })}>{places}</select></label>
        <p className={s.muted}>{say("xf.free", { place: placeCode(st,
          v.from), n: st.num(free), unit, held: st.num(positionOf(w,
          v.itemId, "9999-12-31", v.from).qty) })}</p>
        <label className={s.field}>{say("xf.f.to")}
          <select value={v.to} onChange={(e) =>
            set({ to: e.target.value })}>{places}</select></label>
        <label className={s.field}>{say("xf.f.qty")}
          <input value={v.qty} inputMode="numeric" dir="ltr"
            onChange={(e) => set({ qty: e.target.value })} /></label>
        <label className={s.field}>{say("form.date")}
          <input type="date" value={v.date} max={st.today} dir="ltr"
            onChange={(e) => set({ date: e.target.value })} /></label>
        <label className={s.field}>{say("xf.f.note")}
          <input value={v.note} onChange={(e) =>
            set({ note: e.target.value })} /></label>
        {plan.ok && <p className={s.note}>{say("xf.valueOut")}{" "}
          <Amt n={plan.xfer.value} /></p>}
        <WhyLine why={touched && !plan.ok ? plan.why : null} say={say} />
        <div className={s.actions}>
          <button type="submit" className={`${b.btn} ${b.primary}`}
            disabled={!plan.ok}>{say("xf.send")}</button>
          <a className={`${b.btn} ${b.quiet}`}
            href={hrefOf("stock", "transfers")}>{say("cancel")}</a>
        </div>
      </form>
    </Page>
  );
}

function ReceiveBox(p: { st: Stock; x: Transfer }) {
  const { st, x } = p;
  const { say } = st;
  const toast = useToast();
  const [qty, setQty] = useState(String(x.qty));
  const [date, setDate] = useState(st.today);
  const got = tryQty(qty) ?? -1;
  const act = { type: "stk-xfer-receive" as const, id: x.id, qty: got,
    date, by: st.me, on: st.today };
  const plan = planXferReceive(st.state.stock, st.state.ledgerLog, act);
  return (
    <form className={s.form} onSubmit={(e) => { e.preventDefault();
      if (!plan.ok) return;
      st.act(act);
      toast.show(say("xf.recv.done"));
    }}>
      <h2 className={s.h2}>{say("xf.recv.title")}</h2>
      <label className={s.field}>{say("xf.recv.qty")}
        <input value={qty} inputMode="numeric" dir="ltr"
          onChange={(e) => setQty(e.target.value)} /></label>
      <label className={s.field}>{say("form.date")}
        <input type="date" value={date} max={st.today} dir="ltr"
          onChange={(e) => setDate(e.target.value)} /></label>
      {plan.ok && plan.xfer.shortValue === 0 && <p className={s.note}>
        {say("xf.recv.full")}</p>}
      {plan.ok && plan.xfer.shortValue > 0 && <p className={s.note}>
        {say("xf.recv.short", { n: st.num(x.qty - got), sent:
          st.num(x.qty) })}{" "}{say("xf.recv.lost")}{" "}
        <Amt n={plan.xfer.shortValue} /></p>}
      {plan.ok && <p className={s.muted}>{say("xf.recv.valueIn")}{" "}
        <Amt n={plan.xfer.recvValue} /></p>}
      <WhyLine why={plan.ok ? null : plan.why} say={say} />
      <div className={s.actions}>
        <button type="submit" className={`${b.btn} ${b.primary}`}
          disabled={!plan.ok}>{say("xf.recv.go")}</button>
      </div>
    </form>
  );
}

function CancelBox(p: { st: Stock; x: Transfer }) {
  const { st, x } = p;
  const { say } = st;
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const act = { type: "stk-xfer-cancel" as const, id: x.id,
    date: st.today, note, by: st.me, on: st.today };
  const plan = planXferCancel(st.state.stock, st.state.ledgerLog, act);
  if (!open) {
    return <button type="button" className={`${b.btn} ${b.quiet}`}
      onClick={() => setOpen(true)}>{say("xf.cancel")}</button>;
  }
  return (
    <div className={s.form} role="group" aria-label={say("xf.cancel")}>
      <p className={s.note}>{say("xf.cancel.sure", { place:
        placeCode(st, x.from) })}</p>
      <label className={s.field}>{say("xf.cancel.note")}
        <input value={note} onChange={(e) => setNote(e.target.value)} />
      </label>
      <WhyLine why={plan.ok ? null : plan.why} say={say} />
      <div className={s.actions}>
        <button type="button" className={`${b.btn} ${b.primary}`}
          disabled={!plan.ok} onClick={() => {
            st.act(act);
            toast.show(say("xf.cancel.done"));
            setOpen(false);
          }}>{say("xf.cancel.go")}</button>
        <button type="button" className={`${b.btn} ${b.quiet}`}
          onClick={() => setOpen(false)}>{say("xf.cancel.keep")}</button>
      </div>
    </div>
  );
}

function XferPage(p: { st: Stock; id: string }) {
  const { st } = p;
  const { say, w, lang } = st;
  const api = useLedger();
  const x = xferOf(w, p.id);
  const item = x === undefined ? undefined : itemOf(w, x.itemId);
  if (x === undefined || item === undefined) {
    return <Page title={say("xf.title")}><Tabs at="transfers" say={say} />
      {crumb(st, "xf.back", ["transfers"])}
      <p className={s.muted}>{say("xf.gone")}</p></Page>;
  }
  const unit = st.unitOf(item.unit);
  const place = (id: string) => {
    const pl = placeOf(w, id);
    return <a href={hrefOf("stock", "locations", id)}>
      {pl === undefined ? id : placeLabel(pl, lang)}</a>;
  };
  const j = api.ledger.byId.get(`auto:stock:xfer:${x.id}`);
  return (
    <Page title={say("xf.detail", { id: x.id.toUpperCase() })}>
      <Tabs at="transfers" say={say} />
      <Method say={say} />
      {crumb(st, "xf.back", ["transfers"])}
      <ul className={s.where}>
        <li><strong>{say("form.item")}</strong>{" "}
          <a href={hrefOf("stock", "items", item.id)}>{item.code}</a>{" "}
          {st.nameOf(item)}</li>
        <li><strong>{say("xf.f.from")}</strong> {place(x.from)}</li>
        <li><strong>{say("xf.f.to")}</strong> {place(x.to)}</li>
        <li><strong>{say("form.date")}</strong> {st.day(x.date)}</li>
        <li><span className={s.flag}>{say(`xf.s.${x.status}` as
          WordKey)}</span></li>
        {x.note !== "" && <li><strong>{say("xf.f.note")}</strong>{" "}
          {dataText(st.lang, x.note)}</li>}
      </ul>
      <ul className={s.tiles}>
        <li className={s.tile}>
          <span>{say("xf.left")}</span>
          <span className={s.tileNum}><Explainable explanation={
            explainOf(st, x, item, "units")}>{st.num(x.qty)}
          </Explainable></span>
          <span className={s.muted}>{unit}</span>
        </li>
        <li className={s.tile}>
          <span>{say("xf.valueSent")}</span>
          <span className={s.tileNum}><Explainable explanation={
            explainOf(st, x, item, "value")}><Amt n={x.value} />
          </Explainable></span>
        </li>
        {x.status === "received" && <li className={s.tile}>
          <span>{say("xf.arrived")}</span>
          <span className={s.tileNum}>{st.num(x.recvQty)}</span>
          <span className={s.muted}>{say("xf.result", { n: st.num(
            x.recvQty), sent: st.num(x.qty), day: st.day(x.closed) })}
          </span>
        </li>}
        {x.status === "received" && x.shortValue > 0 && <li
          className={s.tile}>
          <span>{say("xf.lostTitle")}</span>
          <span className={s.tileNum}><Explainable explanation={
            explainOf(st, x, item, "short")}><Amt n={x.shortValue} />
          </Explainable></span>
          {j !== undefined ? <a className={s.link} href={hrefOf("ledger",
            "journals", j.id)}>{say("mv.journal", { n: j.number })}</a>
            : <span className={s.muted}>{say("mv.noJournal")}</span>}
        </li>}
      </ul>
      {x.status === "cancelled" && <p className={s.note}>
        {say("xf.cancelled", { day: st.day(x.closed), place:
          placeCode(st, x.from) })}</p>}
      {x.status === "in-transit" && <p className={s.muted}>
        {say("xf.stillOut")}</p>}
      {x.status === "in-transit" && st.canWork && <>
        <ReceiveBox st={st} x={x} />
        <div className={s.actions}><CancelBox st={st} x={x} /></div>
      </>}
    </Page>
  );
}

/** `#/stock/transfers[/new[/<item>[/<from>]] | /<id>]`. */
export function TransfersPage(p: { st: Stock; rest: string[] }) {
  const [a, c, d] = p.rest;
  if (a === undefined) return <XferList st={p.st} />;
  if (a === "new") return <SendForm st={p.st}
    {...(c === undefined || c === "-" ? {} : { itemId: c })}
    {...(d === undefined ? {} : { from: d })} />;
  return <XferPage st={p.st} id={a} />;
}
