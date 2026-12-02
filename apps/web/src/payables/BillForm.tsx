import { useState } from "react";
import { hrefOf, navigate } from "../demo/route";
import b from "../ui/button.module.css";
import { useToast } from "../ui/Toast";
import { AmountInput, Amt, crumb, Page, Tabs } from "./Bits";
import { Card, SectionHeader } from "../ui/kit";
import { whereOf } from "./where";
import { billNet, billTotal, billVat, duplicatesOf, findingsOf,
  workOutVat } from "./bills";
import { EXPENSE_ACCOUNTS, TAX_CODE_NAMES } from "./chart";
import { TAX_CODES, type Bill, type TaxCode } from "./model";
import type { BillInput } from "./state";
import { newKey, plainAmt, tryAmt } from "./util";
import type { Pay } from "./usePay";
import { supplierOf } from "./world";
import s from "./payables.module.css";

interface LineText { key: string; description: string; net: string;
  vat: string; account: string; taxCode: TaxCode }

const blank = (): LineText => ({ key: newKey(), description: "", net: "",
  vat: "", account: "", taxCode: "UND" });

const fromInput = (i: BillInput): LineText[] => i.lines.length === 0
  ? [blank()] : i.lines.map((l) => ({ key: newKey(),
    description: l.description, net: l.net === 0 ? "" : plainAmt(l.net),
    vat: l.vat === null ? "" : plainAmt(l.vat), account: l.account,
    taxCode: l.taxCode }));

/** What the form holds, as a bill the checks can read. */
function asBill(id: string, f: { supplierId: string; number: string;
  issueDate: string; dueDate: string; printed: string }, lines: LineText[],
base: BillInput | undefined, me: string, on: string): Bill {
  return { id, supplierId: f.supplierId, number: f.number.trim(),
    issueDate: f.issueDate, dueDate: f.dueDate,
    lines: lines.map((l, i) => ({ id: `${id}-l${i + 1}`,
      description: l.description, net: tryAmt(l.net) ?? 0,
      vat: l.vat.trim() === "" ? null : tryAmt(l.vat), account: l.account,
      taxCode: l.taxCode })),
    printedTotal: f.printed.trim() === "" ? null : tryAmt(f.printed),
    state: "draft", source: base?.source ?? "hand",
    fromDraft: base?.fromDraft ?? null, fileHash: base?.fileHash ?? null,
    dupReason: "", by: me, on, submittedBy: null, decidedBy: null,
    decidedOn: null, decideReason: "" };
}

/** A bill being entered or changed while it is still a draft. */
export function BillForm(p: { pay: Pay; id: string; initial?: BillInput }) {
  const { pay } = p;
  const { say, w } = pay;
  const toast = useToast();
  const base = p.initial;
  const [f, setF] = useState({ supplierId: base?.supplierId ?? "",
    number: base?.number ?? "", issueDate: base?.issueDate ?? "",
    dueDate: base?.dueDate ?? "",
    printed: base?.printedTotal == null ? "" : plainAmt(base.printedTotal) });
  const [lines, setLines] = useState<LineText[]>(
    base === undefined ? [blank()] : fromInput(base));
  const [msg, setMsg] = useState("");
  const [open, setOpen] = useState<string[]>([]);
  const bill = asBill(p.id === "" ? "new" : p.id, f, lines, base, pay.me,
    pay.today);
  const sup = supplierOf(w, f.supplierId);
  const found = findingsOf(bill, sup);
  const dups = duplicatesOf(bill, w.bills);
  const bad = lines.some((l) => (l.net.trim() !== "" && tryAmt(l.net) === null)
    || (l.vat.trim() !== "" && tryAmt(l.vat) === null));
  const setLine = (key: string, patch: Partial<LineText>): void =>
    setLines(lines.map((l) => l.key === key ? { ...l, ...patch } : l));
  const work = (): void => {
    const r = workOutVat(bill.lines, f.issueDate);
    if (!r.ok) { setMsg(say(r.code === "BAD_DATE" ? "form.vatNeedsDate"
      : "form.vatFailed")); return; }
    setMsg("");
    setOpen(r.open);
    setLines(lines.map((l, i) => {
      const v = r.vat[bill.lines[i]!.id];
      return v === undefined ? l : { ...l, vat: plainAmt(v) };
    }));
  };
  const save = (): void => {
    if (bad || lines.some((l) => tryAmt(l.net) === null)) {
      setMsg(say("form.badAmount"));
      return;
    }
    const i: BillInput = { id: p.id, supplierId: f.supplierId,
      number: f.number, issueDate: f.issueDate, dueDate: f.dueDate,
      lines: bill.lines.map(({ id: _id, ...rest }) => rest),
      printedTotal: bill.printedTotal, source: base?.source ?? "hand",
      fromDraft: base?.fromDraft ?? null, fileHash: base?.fileHash ?? null };
    const target = p.id === "" ? `bill-${pay.state.payables.next.bill}`
      : p.id;
    pay.act({ type: "pay-bill-save", bill: i, by: pay.me, on: pay.today });
    toast.show(say("form.saved"));
    navigate("payables", "bills", target);
  };
  return (
    <Page title={say(p.id === "" ? "form.newTitle" : "form.editTitle")}>
      <Tabs at="bills" say={say} />
      {crumb(pay, "form.back", ["bills"])}
      <p className={s.muted}>{say("form.intro")}</p>
      <Card container>
      <form className={s.form} onSubmit={(e) => { e.preventDefault();
        save(); }}>
        <label className={s.field}>{say("form.supplier")}
          <select value={f.supplierId} onChange={(e) =>
            setF({ ...f, supplierId: e.target.value })}>
            <option value="">{say("form.pick")}</option>
            {w.suppliers.map((x) => <option key={x.id} value={x.id}>
              {x.name}</option>)}
          </select></label>
        <div className={s.grid2}>
          <label className={s.field}>{say("form.number")}
            <input value={f.number} onChange={(e) =>
              setF({ ...f, number: e.target.value })} /></label>
          <AmountInput label={say("form.printed")} value={f.printed}
            onChange={(v) => setF({ ...f, printed: v })} />
          <label className={s.field}>{say("form.issued")}
            <input type="date" value={f.issueDate} onChange={(e) =>
              setF({ ...f, issueDate: e.target.value })} /></label>
          <label className={s.field}>{say("form.due")}
            <input type="date" value={f.dueDate} onChange={(e) =>
              setF({ ...f, dueDate: e.target.value })} /></label>
        </div>
        <SectionHeader title={say("form.lines")} />
        {lines.map((l, i) => (
          <Card key={l.key} variant="flat" container>
          <div className={s.lines}>
            <div className={s.lineGrid}>
              <label className={s.field}>{say("form.desc", { n: i + 1 })}
                <input value={l.description} onChange={(e) =>
                  setLine(l.key, { description: e.target.value })} /></label>
              <AmountInput label={say("form.net")} value={l.net}
                onChange={(v) => setLine(l.key, { net: v })} />
              <AmountInput label={say("form.vat")} value={l.vat}
                onChange={(v) => setLine(l.key, { vat: v })} />
            </div>
            <div className={s.grid2}>
              <label className={s.field}>{say("form.account")}
                <select value={l.account} onChange={(e) => setLine(l.key,
                  { account: e.target.value })}>
                  <option value="">{say("form.pick")}</option>
                  {EXPENSE_ACCOUNTS.map((a) => <option key={a.code}
                    value={a.code}>{a.code}: {a[pay.lang]}</option>)}
                </select></label>
              <label className={s.field}>{say("form.tax")}
                <select value={l.taxCode} onChange={(e) => setLine(l.key,
                  { taxCode: e.target.value as TaxCode })}>
                  {TAX_CODES.map((c) => <option key={c} value={c}>
                    {c} {TAX_CODE_NAMES[c][pay.lang]}</option>)}
                </select></label>
            </div>
            {lines.length > 1 && <div className={s.actions}>
              <button type="button" className={`${b.btn} ${b.quiet}`}
                onClick={() => setLines(lines.filter((x) =>
                  x.key !== l.key))}>{say("form.removeLine")}</button>
            </div>}
          </div></Card>))}
        <div className={s.actions}>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => setLines([...lines, blank()])}>
            {say("form.addLine")}</button>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={work}>{say("form.workVat")}</button>
        </div>
        <p className={s.muted}>{say("form.workVatNote")}</p>
        {open.length > 0 && <p className={s.honest}>{say("form.vatOpen")}</p>}
        <ul className={s.where}>
          <li><strong>{say("bill.net")}</strong><Amt n={billNet(bill)} /></li>
          <li><strong>{say("bill.vat")}</strong><Amt n={billVat(bill)} /></li>
          <li><strong>{say("bill.total")}</strong>
            <Amt n={billTotal(bill)} /></li>
        </ul>
        {dups.length > 0 && <p className={s.note}>{say("form.dupWarn")}</p>}
        {found.length > 0 && (
          <>
            <p className={s.muted}>{say("form.checks")}</p>
            <ul className={s.checks}>
              {found.map((x) => <li key={`${x.code}${x.path}`}>
                {say(`f.${x.code}` as never)}{whereOf(x.path, say) !== "" &&
                  ` (${whereOf(x.path, say)})`}</li>)}
            </ul>
          </>)}
        {msg !== "" && <p className={s.error} role="alert">{msg}</p>}
        <div className={s.actions}>
          <button type="submit" className={`${b.btn} ${b.primary}`}>
            {say("form.save")}</button>
          <a className={`${b.btn} ${b.quiet}`}
            href={hrefOf("payables", "bills")}>{say("cancel")}</a>
        </div>
      </form>
      </Card>
    </Page>
  );
}
