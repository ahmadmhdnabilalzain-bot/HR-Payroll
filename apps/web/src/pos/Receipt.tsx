import { Explainable } from "../components/explain/Explain";
import { DownloadPdf } from "../pdf";
import { Card, SectionHeader } from "../ui/kit";
import { Amt, Status } from "./Bits";
import { totalExplain, vatExplain } from "./explain";
import type { Sale } from "./model";
import { salePdf, vatBreakdown } from "./receiptPdf";
import type { Pos } from "./usePos";
import { shiftOf } from "./world";
import s from "./pos.module.css";

/**
 * The receipt on screen: what the printed one holds, headed "Demo
 * receipt". The VAT and the total open their working in the explain
 * drawer; every amount goes through <Money/> so Hide amounts masks it.
 */
export function Receipt(p: { pos: Pos; sale: Sale }) {
  const { pos } = p;
  const { say, w } = pos;
  const x = p.sale;
  const sh = shiftOf(w, x.shiftId);
  const footer = pos.lang === "ar" ? w.setup.footerAr : w.setup.footer;
  const names = { shift: sh?.number ?? "", cashier: pos.who(x.cashier),
    day: pos.day, footer };
  return (
    <Card as="section" pad="md" container ariaLabel={say("rc.label")}>
      <p className={s.demo}>{say("rc.demo")}</p>
      <SectionHeader level={2} title={say("rc.heading", { no: x.number })} />
      <ul className={s.where}>
        <li><strong>{say("rc.shift")}</strong>{names.shift}</li>
        <li><strong>{say("rc.cashier")}</strong>{names.cashier}</li>
        <li><strong>{say("rc.date")}</strong>{pos.day(x.date)}</li>
        {x.sync === "queued" && <li><Status state="queued"
          word={say("rc.queued")} /></li>}
        {x.void !== null && <li><Status state="void"
          word={say("rc.void", { why: x.void.reason })} /></li>}
      </ul>
      <div className={s.scroll}>
        <table className={s.table}>
          <thead><tr><th>{say("rc.item")}</th>
            <th className={s.num}>{say("rc.qty")}</th>
            <th className={s.num}>{say("rc.unit")}</th>
            <th>{say("rc.vatCode")}</th>
            <th className={s.num}>{say("t.net")}</th></tr></thead>
          <tbody>
            {x.lines.map((l) => (
              <tr key={l.id}><td>{pos.nameOf(l)}
                {l.linePct > 0 && <span className={s.muted}>{" "}
                  {say("rc.lineDisc", { pct: l.linePct })}</span>}</td>
              <td className={s.num}>{pos.num(l.qty)}</td>
              <td className={s.num}><Amt n={l.unitPrice} /></td>
              <td>{l.vatCode}</td>
              <td className={s.num}><Amt n={l.net} /></td></tr>))}
          </tbody>
        </table>
      </div>
      <SectionHeader level={3} title={say("rc.vatBreakdown")} />
      <ul className={s.where}>
        {vatBreakdown(x.lines).map((b) => (
          <li key={b.code}><strong>{b.code}</strong>
            <span>{say("t.net")} <Amt n={b.net} /></span>
            <span>{say("t.vat")} <Amt n={b.vat} /></span></li>))}
      </ul>
      <ul className={s.where}>
        <li><strong>{say("t.subtotal")}</strong><Amt n={x.subtotal} /></li>
        {x.lineDisc + x.saleDisc > 0 && <li><strong>{say("t.discount")}
        </strong><Amt n={x.lineDisc + x.saleDisc} />
        {x.salePct > 0 && <span className={s.muted}>{say("rc.saleDisc",
          { pct: x.salePct })}</span>}</li>}
        <li><strong>{say("t.net")}</strong><Amt n={x.net} /></li>
        <li><strong>{say("t.vat")}</strong>
          <Explainable explanation={vatExplain(x.id, x.number, x, x.date,
            say)}><Amt n={x.vat} /></Explainable></li>
        <li><strong>{say("t.total")}</strong>
          <Explainable explanation={totalExplain(x.id, x.number, x, x.date,
            say)}><Amt n={x.total} /></Explainable></li>
      </ul>
      <SectionHeader level={3} title={say("rc.payments")} />
      <ul className={s.where}>
        {x.payments.map((q, i) => (
          <li key={i}><strong>{q.method === "cash" ? say("pay.cash")
            : say("pay.card")}</strong><Amt n={q.amount} />
          {q.method === "cash" && q.change > 0 && <span className={s.muted}>
            {say("rc.change")} <Amt n={q.change} /></span>}
          {q.method === "card" && <span className={s.muted}>
            {say("rc.cardAccepted", { ref: q.ref })}</span>}</li>))}
      </ul>
      {footer !== "" && <p className={s.muted}>{footer}</p>}
      <p className={s.honest}>{say("rc.demoNote")}</p>
      <div className={s.actions}>
        <DownloadPdf label={say("rc.pdf")} filename={`receipt-${x.number}.pdf`}
          doc={() => salePdf(x, names, say, pos.lang)} />
      </div>
    </Card>
  );
}
