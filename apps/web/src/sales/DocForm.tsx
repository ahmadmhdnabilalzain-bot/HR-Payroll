import { useState } from "react";
import { hrefOf } from "../demo/route";
import b from "../ui/button.module.css";
import { AmountInput, Back, Err, Page, Tabs } from "./Bits";
import { DocTotals } from "./DocTotals";
import { TAX_CODES, type DocLine, type TaxCode } from "./model";
import { whyNotDoc, type DocWhy, type LineInput } from "./rules";
import type { DocInput } from "./state";
import type { Sales } from "./useSales";
import { plainAmt, tryAmt, tryInt } from "./util";
import type { WordKey } from "./words";
import s from "./sales.module.css";

interface Row { key: string; description: string; qty: string;
  price: string; taxCode: TaxCode }

const rowOf = (l: LineInput, k: number): Row => ({ key: `r${k}`,
  description: l.description, qty: String(l.qty),
  price: plainAmt(l.unitPrice), taxCode: l.taxCode });

const blank = (k: number): Row => ({ key: `r${k}`, description: "",
  qty: "1", price: "", taxCode: "SR" });

/** The typed rows as lines, or null when one is not a line yet. */
function parse(rows: readonly Row[]): LineInput[] | null {
  const out: LineInput[] = [];
  for (const r of rows) {
    const qty = tryInt(r.qty);
    const unitPrice = tryAmt(r.price);
    if (qty === null || unitPrice === null) return null;
    out.push({ description: r.description, qty, unitPrice,
      taxCode: r.taxCode });
  }
  return out;
}

const WHY: Record<DocWhy, WordKey> = { "no-customer": "doc.errCustomer",
  "bad-date": "doc.errDate", "no-lines": "doc.errLines",
  line: "doc.errLine", vat: "doc.errVat" };

/**
 * The form a quote and an invoice share: the customer, the date and the
 * lines (description, quantity, unit price, tax code). The VAT is shown
 * as the engine works it out, with the rule's source; it is never typed.
 */
export function DocForm(p: { sal: Sales; kind: "quote" | "invoice";
  initial: DocInput; title: string; onSave: (d: DocInput) => void }) {
  const { sal } = p;
  const { say, w } = sal;
  const [cust, setCust] = useState(p.initial.customerId);
  const [date, setDate] = useState(p.initial.date);
  const [rows, setRows] = useState<Row[]>(p.initial.lines.length === 0
    ? [blank(0)] : p.initial.lines.map(rowOf));
  const [n, setN] = useState(rows.length);
  const [err, setErr] = useState("");
  const lines = parse(rows);
  const preview: DocLine[] = (lines ?? []).map((l, k) =>
    ({ ...l, id: `p${k}` }));
  const edit = (key: string, x: Partial<Row>) =>
    setRows(rows.map((r) => r.key === key ? { ...r, ...x } : r));
  const save = (): void => {
    if (lines === null) { setErr(say("doc.errLine")); return; }
    const why = whyNotDoc(w, cust, date, lines);
    if (why !== null) { setErr(say(WHY[why]!)); return; }
    setErr("");
    p.onSave({ id: p.initial.id, customerId: cust, date, lines });
  };
  const back = p.kind === "quote" ? "quotes" : "invoices";
  return (
    <Page title={p.title}>
      <Tabs at={back} say={say} />
      <Back say={say} k="form.back" rest={[back]} />
      <form className={s.form} onSubmit={(e) => { e.preventDefault();
        save(); }}>
        <div className={s.grid2}>
          <label className={s.field}>{say("doc.customer")}
            <select value={cust} onChange={(e) => setCust(e.target.value)}>
              <option value="">{say("doc.pick")}</option>
              {w.customers.map((c) => <option key={c.id} value={c.id}>
                {c.name}</option>)}
            </select></label>
          <label className={s.field}>{say("doc.date")}
            <input type="date" value={date}
              onChange={(e) => setDate(e.target.value)} /></label>
        </div>
        {rows.map((r, k) => (
          <fieldset key={r.key} className={s.lineBox}>
            <legend>{say("doc.lineN", { n: k + 1 })}</legend>
            <label className={s.field}>{say("doc.description")}
              <input value={r.description} onChange={(e) =>
                edit(r.key, { description: e.target.value })} /></label>
            <div className={s.lineGrid4}>
              <label className={s.field}>{say("doc.qty")}
                <input value={r.qty} inputMode="numeric" dir="ltr"
                  onChange={(e) => edit(r.key, { qty: e.target.value })} />
              </label>
              <AmountInput label={say("doc.unitPrice")} value={r.price}
                onChange={(v) => edit(r.key, { price: v })} />
              <label className={s.field}>{say("doc.taxCode")}
                <select value={r.taxCode} onChange={(e) => edit(r.key,
                  { taxCode: e.target.value as TaxCode })}>
                  {TAX_CODES.map((t) => <option key={t} value={t}>
                    {say(`tax.${t}`)}</option>)}
                </select></label>
              {rows.length > 1 && <button type="button"
                className={`${b.btn} ${b.quiet}`} onClick={() =>
                  setRows(rows.filter((x) => x.key !== r.key))}>
                {say("doc.removeLine")}</button>}
            </div>
          </fieldset>))}
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => { setRows([...rows, blank(n)]); setN(n + 1); }}>
            {say("doc.addLine")}</button>
        </div>
        {lines !== null && preview.length > 0 &&
          <DocTotals sal={sal} id="draft" subject={p.title} lines={preview}
            date={date} />}
        <Err text={err} />
        <div className={s.actions}>
          <button type="submit" className={`${b.btn} ${b.primary}`}>
            {say("form.saveDraft")}</button>
          <a className={`${b.btn} ${b.quiet}`} href={hrefOf("sales", back)}>
            {say("cancel")}</a>
        </div>
      </form>
    </Page>
  );
}
