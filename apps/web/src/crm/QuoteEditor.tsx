import { useEffect, useRef, useState } from "react";
import { quoteRoute, quoteTotals, quoteValidUntil, isoValid }
  from "@payroll/engine/crm";
import { Explainable } from "../components/explain";
import { hrefOf, navigate } from "../demo/route";
import b from "../ui/button.module.css";
import { AmountInput, Amt, Page, Tabs, parseAmount } from "./bits";
import { stockAdvice, stockPort } from "./ports";
import { filsText, parsePct, parseQty, quoteExplain } from "./quoteLogic";
import { pctText, qtyText } from "./quotePdf";
import type { Crm } from "./useCrm";
import s from "./crm-quotes.module.css";

interface LineText { key: number; offerType: string; description: string;
  qty: string; unit: string; disc: string }

/** The banner text with the amount drawn by <Amt/> (so it can mask). */
function Banner(p: { crm: Crm; total: number }) {
  const { say, tpl } = p.crm;
  const role = quoteRoute(p.total, tpl.quote.tiers);
  if (role === null) return <p className={s.banner} role="status">
    {say("quo.noSecond")}</p>;
  const tier = tpl.quote.tiers.filter((x) => x.minTotal <= p.total).at(-1);
  const [a, z] = say("quo.route", { role: say(`quo.role.${role}`),
    amount: "{amount}" }).split("{amount}");
  return (
    <p className={s.banner} role="status">
      {a}<Amt n={tier?.minTotal ?? 0} />{z}
    </p>
  );
}

/**
 * A quotation being written: lines, live totals from the engine, the
 * sign-off route, the stock figure when stock is on. Saves a draft.
 */
export function QuoteEditor(p: { crm: Crm; oppId?: string; id?: string;
  onDone?: () => void }) {
  const { crm } = p;
  const { say, tpl, w, state } = crm;
  const quote = p.id === undefined ? undefined
    : w.quotes.find((x) => x.id === p.id);
  const oppId = quote?.oppId ?? p.oppId ?? "";
  const opp = w.opps.find((o) => o.id === oppId);
  const keys = useRef(0);
  const blank = (): LineText => ({ key: ++keys.current,
    offerType: tpl.offerTypes.find((o) => o.id === opp?.offerType)?.id ??
      tpl.offerTypes[0]?.id ?? "", description: "", qty: "1", unit: "",
    disc: "" });
  const [lines, setLines] = useState<LineText[]>(() => quote === undefined
    ? [blank()] : quote.current.lines.map((l) => ({ key: ++keys.current,
      offerType: l.offerType, description: l.description,
      qty: qtyText(l.qtyMilli), unit: filsText(l.unit),
      disc: l.discountBp === 0 ? "" : pctText(l.discountBp).slice(0, -1) })));
  const [valid, setValid] = useState(quote?.current.validUntil ??
    quoteValidUntil(crm.today, tpl.quote.validityDays));
  const [note, setNote] = useState(quote?.current.note ?? "");
  const [errs, setErrs] = useState<string[]>([]);
  const [wait, setWait] = useState<number | null>(null);
  const count = state.crm.quotes.length;
  useEffect(() => {
    if (wait === null || count <= wait) return;
    const last = state.crm.quotes[count - 1];
    if (last !== undefined) navigate("crm", "quotes", last.id);
  }, [wait, count, state.crm.quotes]);
  if (!crm.canWork) {
    return <Page title={say("quo.newTitle", { quote: crm.word("quote") })}>
      <Tabs at="quotes" /><p className={s.muted}>{say("quo.readOnly")}</p>
    </Page>;
  }
  if (opp === undefined || (p.id !== undefined && quote === undefined)) {
    return <Page title={say("quo.newTitle", { quote: crm.word("quote") })}>
      <Tabs at="quotes" /><p className={s.muted}>{say("quo.noOpp")}</p>
    </Page>;
  }
  if (quote !== undefined && quote.state !== "draft") {
    return <Page title={say("quo.editTitle", { quote: crm.word("quote"),
      ref: quote.ref })}><Tabs at="quotes" />
      <p className={s.muted}>{say("quo.draftOnly")}</p></Page>;
  }
  const parsed = lines.map((l) => ({ l, qty: parseQty(l.qty),
    unit: parseAmount(l.unit), bp: parsePct(l.disc) }));
  const live = parsed.filter((x) => x.qty !== null && x.unit !== null &&
    x.bp !== null);
  const t = quoteTotals(live.map((x) => ({ id: String(x.l.key),
    qtyMilli: x.qty!, unit: x.unit!, discountBp: x.bp! })),
  tpl.quote.vatPercent);
  const ex = quoteExplain(say, quote?.ref ?? "Q-new", t,
    live.map((x) => x.l.description), tpl.quote.vatPercent);
  const set = (key: number, patch: Partial<LineText>): void =>
    setLines((all) => all.map((x) => x.key === key ? { ...x, ...patch }
      : x));
  const unitOf = (id: string): string => {
    const o = tpl.offerTypes.find((x) => x.id === id);
    return o === undefined ? "" : crm.label(o.unit);
  };
  const save = (): void => {
    const e: string[] = [];
    if (lines.length === 0) e.push(say("quo.err.lines"));
    parsed.forEach((x, i) => {
      const n = i + 1;
      if (x.l.description.trim() === "") e.push(say("quo.err.desc", { n }));
      if (x.qty === null) e.push(say("quo.err.qty", { n }));
      if (x.unit === null) e.push(say("quo.err.price", { n }));
      if (x.bp === null) e.push(say("quo.err.disc", { n }));
    });
    if (!isoValid(valid)) e.push(say("quo.err.date"));
    setErrs(e);
    if (e.length > 0) return;
    crm.act({ type: "crm-quote-save", by: crm.me, on: crm.today,
      quote: { id: quote?.id ?? "", oppId, validUntil: valid, note,
        lines: parsed.map((x) => ({ offerType: x.l.offerType,
          description: x.l.description.trim(), qtyMilli: x.qty!,
          unit: x.unit!, discountBp: x.bp! })) } });
    if (quote === undefined) setWait(count);
    else if (p.onDone !== undefined) p.onDone();
    else navigate("crm", "quotes", quote.id);
  };
  const title = quote === undefined
    ? say("quo.newTitle", { quote: crm.word("quote") })
    : say("quo.editTitle", { quote: crm.word("quote"), ref: quote.ref });
  return (
    <Page title={title}>
      <Tabs at="quotes" />
      <p className={s.muted}>{say("quo.forOpp", { opp: opp.name })}</p>
      <form className={s.form}
        onSubmit={(e) => { e.preventDefault(); save(); }}>
        <h2 className={s.h2}>{say("quo.lines")}</h2>
        {lines.map((l, i) => {
          const n = i + 1;
          const pr = parsed[i]!;
          const stock = pr.qty === null ? null : stockAdvice([{
            offerType: l.offerType, description: l.description,
            qtyMilli: pr.qty }], stockPort())[0] ?? null;
          return (
            <fieldset key={l.key} className={s.lineBox}>
              <legend>{say("quo.lineN", { n })}</legend>
              <div className={s.lineGrid}>
                <label className={s.field}>{say("quo.offer")}
                  <select value={l.offerType}
                    onChange={(e) => set(l.key, { offerType: e.target.value })}>
                    {tpl.offerTypes.map((o) => (
                      <option key={o.id} value={o.id}>{crm.label(o.label)}
                      </option>))}
                  </select></label>
                <label className={`${s.field} ${s.wide}`}>{say("quo.desc")}
                  <input value={l.description} maxLength={200}
                    onChange={(e) => set(l.key,
                      { description: e.target.value })} /></label>
                <label className={s.field}>
                  {say("quo.qty")} {unitOf(l.offerType) !== ""
                    && `(${unitOf(l.offerType)})`}
                  <input value={l.qty} inputMode="decimal" dir="ltr"
                    onChange={(e) => set(l.key, { qty: e.target.value })} />
                </label>
                <AmountInput label={say("quo.unit")} value={l.unit}
                  onChange={(v) => set(l.key, { unit: v })} />
                <label className={s.field}>{say("quo.disc")}
                  <input value={l.disc} inputMode="decimal" dir="ltr"
                    onChange={(e) => set(l.key, { disc: e.target.value })} />
                </label>
                <div className={s.field}>{say("quo.lineNet")}
                  <strong><Amt n={t.lines.find((x) =>
                    x.id === String(l.key))?.net ?? 0} /></strong></div>
              </div>
              {stock !== null && <p className={s.info}>
                {say("quo.stock", { n: stock.available })}</p>}
              {lines.length > 1 && (
                <button type="button" className={`${b.btn} ${b.quiet}`}
                  aria-label={say("quo.remove", { n })}
                  onClick={() => setLines((all) =>
                    all.filter((x) => x.key !== l.key))}>
                  {say("quo.remove", { n })}</button>)}
            </fieldset>
          );
        })}
        <div><button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => setLines((all) => [...all, blank()])}>
          {say("quo.add")}</button></div>
        <dl className={s.totals}>
          <div><dt>{say("quo.subtotal")}</dt><dd><Explainable
            explanation={ex.subtotal}><Amt n={t.subtotal} /></Explainable>
          </dd></div>
          <div><dt>{say("quo.discount")}</dt><dd><Explainable
            explanation={ex.discount}><Amt n={t.discount} /></Explainable>
          </dd></div>
          <div><dt>{say("quo.vat", { pct: tpl.quote.vatPercent })}</dt>
            <dd><Explainable explanation={ex.vat}><Amt n={t.vat} />
            </Explainable></dd></div>
          <div className={s.grand}><dt>{say("quo.total")}</dt><dd>
            <Explainable explanation={ex.total}><Amt n={t.total} />
            </Explainable></dd></div>
        </dl>
        <Banner crm={crm} total={t.total} />
        <label className={s.field}>{say("quo.valid")}
          <input type="date" value={valid} dir="ltr"
            onChange={(e) => setValid(e.target.value)} /></label>
        <label className={s.field}>{say("quo.note")}
          <textarea value={note} maxLength={400}
            onChange={(e) => setNote(e.target.value)} /></label>
        {errs.length > 0 && (
          <div role="alert">{errs.map((m) => (
            <p key={m} className={s.error}>{m}</p>))}</div>)}
        <div className={s.bar}>
          <button type="submit" className={`${b.btn} ${b.primary}`}>
            {say("quo.save")}</button>
          <a className={`${b.btn} ${b.quiet}`}
            href={quote === undefined ? hrefOf("crm", "pipeline")
              : hrefOf("crm", "quotes", quote.id)}
            onClick={(e) => {
              if (p.onDone !== undefined) { e.preventDefault(); p.onDone(); }
            }}>{say("quo.cancel")}</a>
        </div>
      </form>
    </Page>
  );
}
