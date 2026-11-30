import { Explainable } from "../components/explain/Explain";
import { hrefOf } from "../demo/route";
import { Amt, Status } from "./Bits";
import { netExplain, vatExplain } from "./explain-bill";
import { billRows } from "./statement";
import type { Subs } from "./useSubs";
import s from "./subscriptions.module.css";

/** Every bill, with its VAT and where its Sales invoice stands. */
export function BillTable(p: { subs: Subs }) {
  const { subs } = p;
  const { say } = subs;
  const rows = billRows(subs.state);
  if (rows.length === 0) return <p className={s.muted}>{say("bl.none")}</p>;
  return (
    <div className={s.scroll}>
      <table className={s.table}>
        <thead><tr><th>{say("bl.bill")}</th><th>{say("bl.contract")}</th>
          <th>{say("bl.service")}</th>
          <th className={s.num}>{say("bl.net")}</th>
          <th className={s.num}>{say("bl.vat")}</th>
          <th className={s.num}>{say("bl.total")}</th>
          <th>{say("bl.invoice")}</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.bill.id}>
              <td>{r.bill.id}{r.bill.kind === "change" &&
                <span className={s.muted}> {say("bl.change")}</span>}</td>
              <td><a href={hrefOf("subscriptions", "contracts",
                r.contract.id)}>{r.contract.ref}</a> {r.contract.party.name}
              </td>
              <td>{say("bl.dates", { from: subs.day(r.bill.from),
                to: subs.day(r.bill.to) })}</td>
              <td className={s.num}><Explainable explanation={netExplain(
                r.bill, r.contract, say)}><Amt n={r.bill.net} />
              </Explainable></td>
              <td className={s.num}><Explainable explanation={vatExplain(
                r.bill, r.contract, r.vat, r.total, say)}>
                <Amt n={r.vat} /></Explainable></td>
              <td className={s.num}><Amt n={r.total} /></td>
              <td>
                {r.bill.invoiceId !== null && subs.salesOn
                  ? <a href={hrefOf("sales", "invoices", r.bill.invoiceId)}>
                    {r.number === "" ? say("bl.draftInv") : r.number}</a>
                  : null}{" "}
                <Status state={r.shown} word={say(`bl.is.${r.shown}`)} />
              </td>
            </tr>))}
        </tbody>
      </table>
    </div>
  );
}
