import { useState } from "react";
import { hrefOf } from "../demo/route";
import b from "../ui/button.module.css";
import { Amt, Page, Tabs } from "./Bits";
import { BillTable } from "./Billing-bills";
import { Deferred } from "./Billing-deferred";
import { Revenue } from "./Billing-revenue";
import { pendingOf } from "./statement";
import type { Subs } from "./useSubs";
import s from "./subscriptions.module.css";

/**
 * `#/subscriptions/billing`: the cycles due today, the run that makes a
 * DRAFT invoice for each (signed off later in Sales invoicing), every
 * bill with its VAT and invoice, and revenue spread over the term.
 */
export function Billing(p: { subs: Subs }) {
  const { subs } = p;
  const { say, today, me } = subs;
  const [before, setBefore] = useState<number | null>(null);
  const due = subs.p.contracts.flatMap((c) => pendingOf(c, today)
    .map((x) => ({ c, x })));
  const made = before === null ? [] : subs.p.bills.slice(before);
  const drafts = made.filter((x) => x.invoiceId !== null).length;
  const run = () => {
    setBefore(subs.p.bills.length);
    subs.act({ type: "subs-bill-run", through: today, by: me, on: today });
  };
  return (
    <Page title={say("bl.title")}>
      <Tabs at="billing" say={say} />
      <p className={s.muted}>{say("bl.intro")}</p>
      <h2 className={s.h2}>{say("bl.dueTitle", { day: subs.day(today) })}</h2>
      {due.length === 0 && <p className={s.muted}>{say("bl.dueNone")}</p>}
      {due.length > 0 && <div className={s.scroll}>
        <table className={s.table}>
          <thead><tr><th>{say("bl.contract")}</th>
            <th>{say("bl.service")}</th>
            <th className={s.num}>{say("bl.net")}</th>
            <th className={s.num}>{say("bl.vat")}</th>
            <th className={s.num}>{say("bl.total")}</th></tr></thead>
          <tbody>
            {due.map(({ c, x }) => (
              <tr key={`${c.id}:${x.from}`}>
                <td><a href={hrefOf("subscriptions", "contracts", c.id)}>
                  {c.ref}</a> {c.party.name}</td>
                <td>{say("bl.dates", { from: subs.day(x.from),
                  to: subs.day(x.to) })}</td>
                <td className={s.num}><Amt n={x.net} /></td>
                <td className={s.num}><Amt n={x.vat} /></td>
                <td className={s.num}><Amt n={x.total} /></td>
              </tr>))}
          </tbody>
        </table></div>}
      {due.some(({ x }) => x.credit > 0) &&
        <p className={s.muted}>{say("bl.creditUsed")}</p>}
      <div className={s.actions}>
        <button type="button" className={`${b.btn} ${b.primary}`}
          disabled={due.length === 0} onClick={run}>{say("bl.run")}</button>
      </div>
      {before !== null && <p className={s.note} role="status">
        {made.length === 0 ? say("bl.ranNone")
          : subs.salesOn ? say("bl.ranDrafts", { n: made.length,
            drafts }) : say("bl.ranNoSales", { n: made.length })}
        {subs.salesOn && drafts > 0 && <> <a href={hrefOf("sales",
          "invoices")}>{say("bl.toSales")}</a></>}</p>}
      {!subs.salesOn && <p className={s.honest}>{say("bl.noSales")}</p>}
      <h2 className={s.h2}>{say("bl.billsTitle")}</h2>
      <BillTable subs={subs} />
      <Revenue subs={subs} />
      <Deferred subs={subs} />
      <p className={s.honest}>{say("bl.honest")}</p>
    </Page>
  );
}
