import { Explainable } from "../components/explain/Explain";
import { Amt } from "./Bits";
import { totalExplain, vatExplain } from "./explain";
import type { DocLine } from "./model";
import type { Sales } from "./useSales";
import { lineNet, pct, rateSource, totalsOf } from "./vat";
import s from "./sales.module.css";

/**
 * A document's lines and totals. The VAT of each line is the engine's,
 * at the rule pack's rate on the document's date, and the rule's
 * source is named under the table. The VAT and the total open their
 * working in the explain drawer.
 */
export function DocTotals(p: { sal: Sales; id: string; subject: string;
  lines: readonly DocLine[]; date: string }) {
  const { say } = p.sal;
  const t = totalsOf(p.lines, p.date);
  const r = rateSource(p.date);
  return (
    <>
      <div className={s.scroll}>
        <table className={s.table}>
          <thead><tr><th>{say("doc.description")}</th>
            <th className={s.num}>{say("doc.qty")}</th>
            <th className={s.num}>{say("doc.unitPrice")}</th>
            <th>{say("doc.taxCode")}</th>
            <th className={s.num}>{say("doc.net")}</th>
            <th className={s.num}>{say("doc.vat")}</th></tr></thead>
          <tbody>
            {p.lines.map((l) => (
              <tr key={l.id}><td>{l.description}</td>
                <td className={s.num}>{l.qty}</td>
                <td className={s.num}><Amt n={l.unitPrice} /></td>
                <td>{say(`tax.${l.taxCode}`)}</td>
                <td className={s.num}><Amt n={lineNet(l)} /></td>
                <td className={s.num}><Amt n={t.byLine[l.id] ?? 0} /></td>
              </tr>))}
          </tbody>
          <tfoot>
            <tr><th colSpan={4}>{say("doc.net")}</th>
              <td className={s.num} colSpan={2}><Amt n={t.net} /></td></tr>
            <tr><th colSpan={4}>{say("doc.vat")}</th>
              <td className={s.num} colSpan={2}>
                <Explainable explanation={vatExplain(p.id, p.subject,
                  p.lines, p.date, say)}><Amt n={t.vat} /></Explainable>
              </td></tr>
            <tr><th colSpan={4}>{say("doc.total")}</th>
              <td className={s.num} colSpan={2}>
                <Explainable explanation={totalExplain(p.id, p.subject,
                  p.lines, p.date, say)}><Amt n={t.total} /></Explainable>
              </td></tr>
          </tfoot>
        </table>
      </div>
      {!t.vatOk && <p className={s.error} role="alert">
        {say("doc.errVat")}</p>}
      <p className={s.muted}>{r === null ? say("doc.noRate")
        : say("doc.rateSource", { rate: pct(r.bps), note: r.note,
          pack: r.pack })}{" "}
        {r !== null && r.url !== "" && <a href={r.url} target="_blank"
          rel="noopener noreferrer">{say("doc.sourceLink")}</a>}</p>
    </>
  );
}
