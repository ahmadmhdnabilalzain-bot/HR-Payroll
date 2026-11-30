import { useState } from "react";
import { hrefOf } from "../demo/route";
import b from "../ui/button.module.css";
import { Amt, Page, Status, Tabs } from "./Bits";
import { mayWork } from "./access";
import type { Shown } from "./model";
import type { Sales } from "./useSales";
import { customerOf } from "./world";
import s from "./sales.module.css";

const FILTERS: ("all" | Shown)[] = ["all", "draft", "waiting", "issued",
  "part-paid", "paid", "void"];

/** `#/sales/invoices`: every sales invoice, filtered by where it stands. */
export function InvoiceList(p: { sal: Sales }) {
  const { sal } = p;
  const { say, w } = sal;
  const [filter, setFilter] = useState<"all" | Shown>("all");
  const rows = w.invoices.filter((x) => filter === "all" ||
    x.shown === filter);
  return (
    <Page title={say("inv.title")}>
      <Tabs at="invoices" say={say} />
      <p className={s.muted}>{say("inv.intro")}</p>
      {mayWork(sal.seat) && <div className={s.actions}>
        <a className={`${b.btn} ${b.primary}`}
          href={hrefOf("sales", "invoices", "new")}>{say("inv.add")}</a>
      </div>}
      <div className={s.actions} role="group" aria-label={say("inv.filter")}>
        {FILTERS.map((f) => (
          <button key={f} type="button" aria-pressed={filter === f}
            className={`${b.btn} ${filter === f ? b.primary : b.quiet}`}
            onClick={() => setFilter(f)}>{say(`if.${f}`)}</button>))}
      </div>
      {rows.length === 0 && <p className={s.muted}>{say("inv.none")}</p>}
      <ul className={s.rows}>
        {rows.map((x) => (
          <li key={x.id} className={s.row}>
            <div className={s.rowMain}>
              <a href={hrefOf("sales", "invoices", x.id)}>
                <strong>{x.number === "" ? say("inv.noNumber") : x.number}
                </strong></a>
              <span>{customerOf(w, x.customerId)?.name ?? ""}</span>
              <span className={s.muted}>{say("inv.dates", {
                day: sal.day(x.date), due: sal.day(x.dueDate) })}</span>
            </div>
            <div className={s.rowSide}>
              <Status state={x.shown} word={say(`is.${x.shown}`)} />
              <Amt n={x.total} />
            </div>
          </li>))}
      </ul>
    </Page>
  );
}
