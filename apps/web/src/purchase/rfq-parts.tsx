import type { QuoteComparison } from "@payroll/engine";
import { useState } from "react";
import { Explainable, ExplainLink } from "../components/explain/Explain";
import { hrefOf } from "../demo/route";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { AmountInput, Amt, plainAmt, tryAmt } from "./Bits";
import { compareExplain } from "./explain-req";
import type { LineInput } from "./lines-req";
import type { Fils, Rfq } from "./model";
import type { Pur } from "./usePur";
import { Card, SectionHeader } from "../ui/kit";
import s from "../payables/payables.module.css";
import pc from "./purchase.module.css";

/**
 * The working parts of a request for quotes: who is asked, a quote as
 * it comes in, the comparison table, and the award. Each part checks
 * what it can in words; the reducer checks everything again.
 */
const inputsOf = (r: Rfq): LineInput[] => r.lines.map(
  ({ id: _id, ...rest }) => rest);

/** Supplier tick boxes (Payables' master), with the way to add one. */
export function SupplierPick(p: { pur: Pur; value: string[];
  onChange: (v: string[]) => void; locked?: readonly string[] }) {
  const { pur } = p;
  const { say } = pur;
  if (pur.pay === null) return <Card variant="tinted" tone="attention">
    <p>{say("rfq.payOff")}</p></Card>;
  const all = pur.pay.suppliers;
  return (
    <Card container>
    <fieldset className={s.form}>
      <legend className={pc.legend}>{say("rfq.suppliers")}</legend>
      {all.length === 0 && <p className={s.muted}>{say("rfq.noSuppliers")}
      </p>}
      {all.map((x) => {
        const on = p.value.includes(x.id);
        const locked = p.locked?.includes(x.id) === true;
        return (
          <label key={x.id} className={pc.pick}>
            <input type="checkbox" checked={on} disabled={locked}
              onChange={() => p.onChange(on ? p.value.filter((y) =>
                y !== x.id) : [...p.value, x.id])} />
            <span>{x.name}</span><span />
          </label>);
      })}
      <p className={s.muted}><a href={hrefOf("payables", "suppliers", "new")}>
        {say("rfq.addSupplier")}</a></p>
    </fieldset>
    </Card>
  );
}

/** Change who is asked while the request is open. */
export function InviteForm(p: { pur: Pur; r: Rfq }) {
  const { pur, r } = p;
  const { say } = pur;
  const toast = useToast();
  const [ids, setIds] = useState<string[]>(r.supplierIds);
  const [msg, setMsg] = useState("");
  const answered = r.quotes.map((q) => q.supplierId);
  const save = (): void => {
    if (ids.length === 0) { setMsg(say("rfq.v.suppliers")); return; }
    setMsg("");
    pur.act({ type: "pur-rfq-save", rfq: { id: r.id, reqId: r.reqId,
      title: r.title, costCentre: r.costCentre, lines: inputsOf(r),
      supplierIds: ids }, by: pur.me, on: pur.today });
    toast.show(say("rfq.inviteSaved"));
  };
  return (
    <Card container>
    <details className={pc.details}>
      <summary className={pc.summary}>{say("rfq.invite")}</summary>
      <div className={s.form}>
        <p className={s.muted}>{say("rfq.inviteNote")}</p>
        <SupplierPick pur={pur} value={ids} onChange={setIds}
          locked={answered} />
        {msg !== "" && <p className={s.error} role="alert">{msg}</p>}
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={save}>{say("rfq.inviteSave")}</button></div>
      </div>
    </details>
    </Card>
  );
}

/** Record (or replace) one supplier's quote. */
export function QuoteForm(p: { pur: Pur; r: Rfq }) {
  const { pur, r } = p;
  const { say } = pur;
  const toast = useToast();
  const blank = { supplierId: "", lead: "", valid: "", note: "",
    prices: {} as Record<string, string> };
  const [f, setF] = useState(blank);
  const [errors, setErrors] = useState<string[]>([]);
  const had = r.quotes.find((q) => q.supplierId === f.supplierId);
  const pick = (id: string): void => {
    const q = r.quotes.find((x) => x.supplierId === id);
    setF(q === undefined ? { ...blank, supplierId: id } : {
      supplierId: id, lead: String(q.leadDays), valid: q.validUntil,
      note: q.note, prices: Object.fromEntries(Object.entries(q.prices)
        .map(([k, v]) => [k, v === null ? "" : plainAmt(v)])) });
  };
  const save = (): void => {
    const errs: string[] = [];
    if (f.supplierId === "") errs.push(say("rfq.v.supplier"));
    const lead = /^\d{1,3}$/.test(f.lead.trim()) ? Number(f.lead) : -1;
    if (lead < 0 || lead > 730) errs.push(say("rfq.v.lead"));
    if (f.valid === "") errs.push(say("rfq.v.valid"));
    const prices: Record<string, Fils | null> = {};
    r.lines.forEach((l, i) => {
      const t = (f.prices[l.id] ?? "").trim();
      const v = t === "" ? null : tryAmt(t);
      if (t !== "" && v === null) errs.push(say("rfq.v.price", { n: i + 1 }));
      prices[l.id] = v;
    });
    if (Object.values(prices).every((v) => v === null)) {
      errs.push(say("rfq.v.noPrice"));
    }
    setErrors(errs);
    if (errs.length > 0) return;
    pur.act({ type: "pur-rfq-quote", id: r.id, quote: { supplierId:
      f.supplierId, leadDays: lead, validUntil: f.valid, prices,
    note: f.note }, by: pur.me, on: pur.today });
    toast.show(say("rfq.qSaved"));
    setF(blank);
  };
  return (
    <Card container>
    <form className={s.form} noValidate onSubmit={(e) => {
      e.preventDefault(); save(); }}>
      <SectionHeader title={say("rfq.record")} />
      <label className={s.field}>{say("rfq.qSupplier")}
        <select value={f.supplierId} onChange={(e) => pick(e.target.value)}>
          <option value="">{say("req.pick")}</option>
          {r.supplierIds.map((id) => <option key={id} value={id}>
            {pur.supplier(id) || id}</option>)}
        </select></label>
      {had !== undefined && <p className={s.muted}>{say("rfq.qReplace")}</p>}
      <div className={s.grid2}>
        <label className={s.field}>{say("rfq.qLead")}
          <input value={f.lead} inputMode="numeric" dir="ltr"
            onChange={(e) => setF({ ...f, lead: e.target.value })} /></label>
        <label className={s.field}>{say("rfq.qValid")}
          <input type="date" value={f.valid} onChange={(e) =>
            setF({ ...f, valid: e.target.value })} /></label>
      </div>
      {r.lines.map((l, i) => (
        <AmountInput key={l.id} label={say("rfq.qPrice", { n: i + 1,
          desc: l.description })} value={f.prices[l.id] ?? ""}
        onChange={(v) => setF({ ...f, prices: { ...f.prices,
          [l.id]: v } })} />))}
      <label className={s.field}>{say("rfq.qNote")}
        <input value={f.note} maxLength={300} onChange={(e) =>
          setF({ ...f, note: e.target.value })} /></label>
      {errors.length > 0 && <ul className={s.checks} role="alert">
        {errors.map((x) => <li key={x} className={s.error}>{x}</li>)}</ul>}
      <div className={s.actions}>
        <button type="submit" className={`${b.btn} ${b.primary}`}>
          {say("rfq.qSave")}</button></div>
    </form>
    </Card>
  );
}

/** The quotes side by side: best price per line, flags, rank. */
export function Comparison(p: { pur: Pur; r: Rfq; c: QuoteComparison }) {
  const { pur, r, c } = p;
  const { say } = pur;
  if (c.quotes.length === 0) {
    return <p className={s.muted}>{say("rfq.cNone")}</p>;
  }
  const name = (id: string): string => pur.supplier(id) || id;
  const ex = compareExplain(r, c, say, name, pur.day);
  const rec = c.recommendedId;
  return (
    <>
      <div className={s.scroll}>
        <table className={s.table}>
          <thead><tr><th>{say("rfq.cLine")}</th>
            {c.quotes.map((q) => <th key={q.supplierId} className={s.num}>
              {name(q.supplierId)}<br /><span className={s.muted}>
                {say("rfq.cValid", { date: pur.day(r.quotes.find((x) =>
                  x.supplierId === q.supplierId)?.validUntil ?? "") })}
              </span></th>)}</tr></thead>
          <tbody>
            {r.lines.map((l) => (
              <tr key={l.id}><td>{l.description}</td>
                {c.quotes.map((q) => {
                  const x = q.lines.find((y) => y.lineId === l.id);
                  return <td key={q.supplierId} className={s.num}>
                    {x?.unitFils == null ? say("rfq.cNotQuoted")
                      : <>{x.best ? <strong><Amt n={x.unitFils} /></strong>
                        : <Amt n={x.unitFils} />}{x.best &&
                          ` (${say("rfq.cBest")})`}</>}</td>;
                })}</tr>))}
          </tbody>
          <tfoot>
            <tr><th>{say("rfq.cTotal")}</th>{c.quotes.map((q) =>
              <td key={q.supplierId} className={s.num}>
                <Amt n={q.netTotal} /></td>)}</tr>
            <tr><th>{say("rfq.cLead")}</th>{c.quotes.map((q) =>
              <td key={q.supplierId} className={s.num}>{q.leadDays}</td>)}
            </tr>
            <tr><th>{say("rfq.cRank")}</th>{c.quotes.map((q) =>
              <td key={q.supplierId} className={s.num}>{q.rank !== null
                ? q.rank : q.expired ? say("rfq.cExpired")
                  : !q.complete ? say("rfq.cIncomplete")
                    : say("rfq.cUnranked")}</td>)}</tr>
            <tr><th>{say("rfq.cSaving")}</th>{c.quotes.map((q) =>
              <td key={q.supplierId} className={s.num}>{q.rank === null
                ? "-" : <Amt n={q.savingFils} />}</td>)}</tr>
          </tfoot>
        </table>
      </div>
      <Card variant="tinted" tone="info">
        <p>
          {rec === null ? say("rfq.cNoRec") : <Explainable explanation={ex}>
            {say("rfq.cRecommended", { name: name(rec) })}</Explainable>}
        </p>
      </Card>
      <p className={s.muted}><ExplainLink explanation={ex}>
        {say("rfq.cWhy")}</ExplainLink></p>
    </>
  );
}

/** Award one quote; a reason when it is not the recommended one. */
export function AwardForm(p: { pur: Pur; r: Rfq; c: QuoteComparison }) {
  const { pur, r, c } = p;
  const { say } = pur;
  const toast = useToast();
  const ok = c.quotes.filter((q) => q.complete && !q.expired);
  // Untouched, the pick follows the recommendation: a quote recorded
  // after the form first showed can change which one that is.
  const [picked, setPick] = useState<string | null>(null);
  const pick = picked ?? c.recommendedId ?? "";
  const [reason, setReason] = useState("");
  const [msg, setMsg] = useState("");
  if (ok.length === 0) return <p className={s.muted}>{say("rfq.aCannot")}</p>;
  const chosen = ok.find((q) => q.supplierId === pick);
  const award = (): void => {
    if (chosen === undefined) { setMsg(say("rfq.aCannot")); return; }
    if (chosen.rank !== 1 && reason.trim().length < 3) {
      setMsg(say("rfq.aNeed")); return;
    }
    setMsg("");
    pur.act({ type: "pur-rfq-award", id: r.id, supplierId: pick, reason,
      by: pur.me, on: pur.today });
    toast.show(say("rfq.awarded", { name: pur.supplier(pick) }), () =>
      pur.act({ type: "pur-rfq-unaward", id: r.id, by: pur.me }));
  };
  return (
    <Card container>
    <div className={s.form}>
      <SectionHeader title={say("rfq.award")} />
      <label className={s.field}>{say("rfq.aPick")}
        <select value={pick} onChange={(e) => setPick(e.target.value)}>
          <option value="">{say("req.pick")}</option>
          {ok.map((q) => <option key={q.supplierId} value={q.supplierId}>
            {pur.supplier(q.supplierId) || q.supplierId}</option>)}
        </select></label>
      <label className={s.field}>{say("rfq.aReason")}
        <input value={reason} maxLength={300} onChange={(e) =>
          setReason(e.target.value)} /></label>
      {msg !== "" && <p className={s.error} role="alert">{msg}</p>}
      <div className={s.actions}>
        <button type="button" className={`${b.btn} ${b.primary}`}
          onClick={award}>{say("rfq.aSave")}</button></div>
    </div>
    </Card>
  );
}
