import { useState } from "react";
import { hrefOf, navigate } from "../demo/route";
import b from "../ui/button.module.css";
import { buttonClass, Segmented } from "../ui/Button";
import { DataTable } from "../ui/DataTable";
import { Empty } from "../ui/templates";
import { useToast } from "../ui/Toast";
import { Amt, Page, Status, Tabs } from "./Bits";
import { mayWork } from "./access";
import { billTotal } from "./bills";
import { fromReading } from "./fromReading";
import type { BillState } from "./model";
import type { Pay } from "./usePay";
import { billConfirmed, supplierOf } from "./world";
import s from "./payables.module.css";

const FILTERS: ("all" | BillState)[] = ["all", "draft", "waiting",
  "booked", "paid", "declined"];

/** `#/payables/bills`: every bill, and signed-off documents to start from. */
export function BillList(p: { pay: Pay }) {
  const { pay } = p;
  const { say, w, state } = pay;
  const toast = useToast();
  const [filter, setFilter] = useState<"all" | BillState>("all");
  const rows = w.bills.filter((x) => filter === "all" || x.state === filter);
  const waiting = w.bills.filter((x) => x.state === "waiting").length;
  const used = new Set(w.bills.map((x) => x.fromDraft));
  const work = mayWork(pay.seat);
  const ready = state.drafts.filter((d) => d.target === "payable" &&
    d.state === "signed-off" && !used.has(d.id));
  const start = (id: string): void => {
    const d = state.drafts.find((x) => x.id === id);
    const r = d === undefined ? undefined
      : state.readings.find((x) => x.id === d.readingId);
    if (d === undefined) return;
    const m = fromReading(d, r, w.suppliers);
    if (!m.ok) { toast.show(say("bill.mapFailed")); return; }
    const newId = `bill-${state.payables.next.bill}`;
    pay.act({ type: "pay-bill-save", bill: m.value.input, by: pay.me,
      on: pay.today });
    toast.show(say("bill.started"));
    navigate("payables", "bills", newId);
  };
  return (
    <Page title={say("bill.title")} lede={say("bill.intro")}
      state={waiting > 0
        ? { word: say("ps.waiting", { n: waiting }), tone: "warning" }
        : { word: say("ps.upToDate"), tone: "success" }}
      actions={work ? <a className={buttonClass("primary")}
        href={hrefOf("payables", "bills", "new")}>{say("bill.add")}</a>
        : undefined}>
      <Tabs at="bills" say={say} />
      {work && (
        <>
          <h2 className={s.h2}>{say("bill.fromDocs")}</h2>
          <p className={s.muted}>{say("bill.fromDocsNote")}</p>
          {ready.length === 0 && <Empty compact title={say("bill.noDocs")}
            action={<a className={buttonClass("secondary")}
              href={hrefOf("docread")}>{say("bill.openDocs")}</a>} />}
          <ul className={s.rows}>
            {ready.map((d) => {
              const m = fromReading(d, state.readings.find((x) =>
                x.id === d.readingId), w.suppliers);
              const sup = m.ok ? m.value.supplierId : null;
              return (
                <li key={d.id} className={s.row}>
                  <div className={s.rowMain}>
                    <strong>{d.values.supplier ?? say("bill.unknownSup")}
                    </strong>
                    <span className={s.muted}>{say("bill.invoiceNo", {
                      n: d.values.number ?? "" })}</span>
                    <span className={s.muted}>{sup === null
                      ? say("bill.supplierNew") : say("bill.supplierKnown")}
                    </span>
                  </div>
                  <div className={s.rowActions}>
                    {sup === null ? (
                      <a className={`${b.btn} ${b.secondary}`}
                        href={hrefOf("payables", "suppliers", "new", "from",
                          d.id)}>{say("bill.addSupplierFirst")}</a>
                    ) : (
                      <button type="button" className={`${b.btn} ${b.primary}`}
                        onClick={() => start(d.id)}>{say("bill.start")}
                      </button>)}
                  </div>
                </li>);
            })}
          </ul>
        </>)}
      <h2 className={s.h2}>{say("bill.all")}</h2>
      <Segmented<"all" | BillState> label={say("bill.filter")} value={filter}
        options={FILTERS.map((f) => ({ value: f, label: say(`bf.${f}`) }))}
        onChange={setFilter} className={s["filter"] ?? ""} />
      {rows.length === 0 ? <Empty compact title={say("bill.none")}
        filtered={filter !== "all"} onClear={() => setFilter("all")} />
        : <DataTable caption={say("bill.all")} rows={rows}
          rowKey={(x) => x.id}
          href={(x) => hrefOf("payables", "bills", x.id)}
          columns={[
            { key: "number", head: say("bill.number"), cell: (x) =>
              x.number === "" ? say("bill.noNumber") : x.number },
            { key: "supplier", head: say("form.supplier"), cell: (x) =>
              supplierOf(w, x.supplierId)?.name ?? "" },
            { key: "issued", head: say("form.issued"), cell: (x) =>
              pay.day(x.issueDate) },
            { key: "due", head: say("form.due"), cell: (x) =>
              pay.day(x.dueDate) },
            { key: "amount", head: say("bill.total"), end: true,
              cell: (x) => <Amt n={billTotal(x)} /> },
            { key: "status", head: say("col.status"), cell: (x) => (
              <>
                <Status state={x.state} word={say(`bs.${x.state}`)} />
                {x.state === "paid" && <span className={s.cellNote}>
                  {billConfirmed(w, pay.rec, x.id) ? say("bill.confirmed")
                    : say("bill.notOnStatement")}</span>}
              </>) },
          ]}
          totals={{ number: say("bill.total"),
            amount: <Amt n={rows.reduce((n, x) => n + billTotal(x), 0)} /> }}
        />}
    </Page>
  );
}
