import { hrefOf } from "../demo/route";
import type { ViewProps } from "../kernel/ui";
import { Page, Tabs } from "./Bits";
import { BankCheck } from "./BankCheck";
import { BillForm } from "./BillForm";
import { BillList } from "./Bills";
import { BillPage } from "./BillPage";
import { BatchList, BatchPage } from "./Payments";
import { SupplierForm, SupplierList, SupplierPage } from "./Suppliers";
import { usePay, type Pay } from "./usePay";
import { waitingFor } from "./work";
import { holdOf } from "./world";
import s from "./payables.module.css";

function Overview(p: { pay: Pay }) {
  const { pay } = p;
  const { say, w, rec } = pay;
  const mine = waitingFor(pay.state, pay.me);
  const ready = w.bills.filter((x) => x.state === "booked" &&
    holdOf(w, x.id) === null).length;
  const toPay = w.batches.filter((x) => x.state === "signed-off").length;
  const tiles: [string, number, string[], string][] = [
    [say("ov.suppliers"), w.suppliers.length, ["suppliers"],
      say("ov.suppliersNote", { n: mine.changes.length })],
    [say("ov.bills"), w.bills.length, ["bills"],
      say("ov.billsNote", { n: mine.bills.length })],
    [say("ov.ready"), ready, ["payments"], say("ov.readyNote")],
    [say("ov.toPay"), toPay, ["payments"], say("ov.toPayNote",
      { n: mine.batches.length })],
    [say("ov.unexplained"), rec.unexplained.length, ["statement"],
      say("ov.unexplainedNote")],
  ];
  return (
    <Page title={say("ov.title")} crumbs={[]}>
      <Tabs at="" say={say} />
      <p className={s.muted}>{say("ov.intro")}</p>
      <ul className={s.tiles}>
        {tiles.map(([label, n, rest, note]) => (
          <li key={label} className={s.tile}>
            <a href={hrefOf("payables", ...rest)}>{label}</a>
            <span className={s.tileNum}>{n}</span>
            <span className={s.muted}>{note}</span>
          </li>))}
      </ul>
      <h2 className={s.h2}>{say("ov.steps")}</h2>
      <ol className={s.checks}>
        {(["ov.s1", "ov.s2", "ov.s3", "ov.s4", "ov.s5", "ov.s6"] as const)
          .map((k) => <li key={k}>{say(k)}</li>)}
      </ol>
      <p className={s.honest}>{say("ov.honest")}</p>
    </Page>
  );
}

/** `#/payables/...`: the one view of the module; it guards the seat. */
export function PayablesView(p: ViewProps) {
  const pay = usePay();
  const [a, b, c, d] = p.rest;
  if (!pay.allowed) {
    return <Page title={pay.say("na.title")} crumbs={[]}>
      <p className={s.muted}>{pay.say("na.body")}</p></Page>;
  }
  if (a === "suppliers") {
    if (b === "new") return <SupplierForm pay={pay}
      {...(c === "from" && d !== undefined ? { fromDraft: d } : {})} />;
    return b === undefined ? <SupplierList pay={pay} />
      : <SupplierPage pay={pay} id={b} />;
  }
  if (a === "bills") {
    if (b === "new") return <BillForm pay={pay} id="" />;
    return b === undefined ? <BillList pay={pay} />
      : <BillPage pay={pay} id={b} edit={c === "edit"} />;
  }
  if (a === "payments") {
    if (b === "new") return <BatchList pay={pay}
      {...(c === undefined ? {} : { pre: c })} />;
    return b === undefined ? <BatchList pay={pay} />
      : <BatchPage pay={pay} id={b} />;
  }
  if (a === "statement") return <BankCheck pay={pay} />;
  return <Overview pay={pay} />;
}
