import { useState } from "react";
import { hrefOf } from "../demo/route";
import b from "../ui/button.module.css";
import { Amt, Page, Status, Tabs } from "./Bits";
import { mayWork } from "./access";
import type { Shown } from "./model";
import type { Sales } from "./useSales";
import { customerOf } from "./world";
import { Empty } from "../ui/templates";
import { Card } from "../ui/kit";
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
      <div className={b.seg} role="group" aria-label={say("inv.filter")}>
        {FILTERS.filter((f) => f === "all" || filter === f ||
          w.invoices.some((x) => x.shown === f)).map((f) => (
          <button key={f} type="button" aria-pressed={filter === f}
            className={b.segItem}
            onClick={() => setFilter(f)}>{say(`if.${f}`)}</button>))}
      </div>
      {rows.length === 0 && <Empty compact title={say("inv.none")} />}
      <Card as="section" pad="none" container ariaLabel={say("inv.title")}>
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
      </Card>
    </Page>
  );
}
