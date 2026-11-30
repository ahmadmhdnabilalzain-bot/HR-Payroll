import { hrefOf } from "../demo/route";
import { Amt, Back, CHIP, Page, Status, Tabs } from "./Bits";
import { ContractActs } from "./ContractActs";
import { invoiceOf, salesOn } from "./ports";
import type { Bill } from "./model";
import type { Subs } from "./useSubs";
import { billsOf, contractOf, nextPeriod, shownState } from "./world";
import s from "./subscriptions.module.css";

/** What a bill's invoice is, in words, and where to open it. */
function InvoiceCell(p: { subs: Subs; b: Bill }) {
  const { subs, b } = p;
  const { say } = subs;
  if (b.opening) return <span>{say("ct.opening")}</span>;
  if (b.net <= 0) return <span>{say("ct.covered")}</span>;
  if (b.invoiceId === null) return <span>{say("ct.noDraft")}</span>;
  const f = invoiceOf(subs.state, b.invoiceId);
  const word = f === null ? say("ct.draft") : f.voided ? say("ct.voided")
    : f.issued ? say("ct.issued", { no: f.number }) : say("ct.draft");
  return salesOn() ? <a href={hrefOf("sales", "invoices", b.invoiceId)}>
    {word}</a> : <span>{word}</span>;
}

/** `#/subscriptions/contracts/:id`: one contract and what can be done. */
export function ContractPage(p: { subs: Subs; id: string }) {
  const { subs } = p;
  const { say, today } = subs;
  const c = contractOf(subs.p, p.id);
  if (c === undefined) {
    return <Page title={say("co.title")}><Tabs at="contracts" say={say} />
      <p className={s.muted}>{say("ct.missing")}</p>
      <Back say={say} k="co.back" rest={["contracts"]} /></Page>;
  }
  const bills = billsOf(subs.p, c.id);
  const st = shownState(c, today);
  const n = nextPeriod(c);
  const recs = subs.p.recs.filter((r) => bills.some((b) =>
    b.id === r.billId)).reduce((a, r) => a + r.amount, 0);
  const rows: [string, string][] = [
    [say("ct.customer"), c.party.name],
    [say("ct.plan"), subs.lang === "ar" ? c.planNameAr : c.planName],
    [say("ct.cycle"), say(`cy.${c.cycle}`)],
    [say("ct.start"), subs.day(c.start)],
    [say("ct.end"), subs.day(c.endDate)],
    [say("ct.next"), n === null || c.state !== "active" ? "-"
      : subs.day(n.from)],
    [say("ct.renewals"), String(c.renewals)],
  ];
  return (
    <Page title={`${c.ref}, ${c.party.name}`}>
      <Tabs at="contracts" say={say} />
      <Back say={say} k="co.back" rest={["contracts"]} />
      <p><Status state={CHIP[st]!} word={say(`cs.${st}`)} /></p>
      <dl className={s.where}>
        {rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
        <div><dt>{say("ct.price")}</dt><dd><Amt n={c.price} /></dd></div>
        {c.credit > 0 && <div><dt>{say("ct.credit")}</dt>
          <dd><Amt n={c.credit} /></dd></div>}
        <div><dt>{say("ct.recognised")}</dt><dd><Amt n={recs} /></dd></div>
      </dl>
      {c.cancel !== null && <p className={s.note}>{say("ct.cancelled", {
        day: subs.day(c.cancel.date), reason: c.cancel.reason })}</p>}
      <ContractActs subs={subs} c={c} />
      <h2 className={s.h2}>{say("ct.schedule")}</h2>
      {bills.length === 0 ? <p className={s.muted}>{say("ct.noBills")}</p>
        : <div className={s.scroll}><table className={s.table}>
          <thead><tr><th>{say("ct.period")}</th><th>{say("ct.kind")}</th>
            <th className={s.num}>{say("ct.net")}</th>
            <th>{say("ct.invoice")}</th></tr></thead>
          <tbody>{bills.map((b) => (
            <tr key={b.id}><td>{subs.day(b.from)} - {subs.day(b.to)}</td>
              <td>{say(`ct.k.${b.kind}`)}</td>
              <td className={s.num}><Amt n={b.net} /></td>
              <td><InvoiceCell subs={subs} b={b} /></td></tr>))}
          </tbody></table></div>}
      <h2 className={s.h2}>{say("ct.changes")}</h2>
      {c.changes.length === 0 ? <p className={s.muted}>{say("ct.noChanges")}
      </p> : <ul className={s.rows}>{c.changes.map((x) => (
        <li key={x.id} className={s.row}><div className={s.rowMain}>
          <strong>{say(`ct.c.${x.kind}`)}</strong>
          <span className={s.muted}>{say("ct.changeLine", {
            day: subs.day(x.on), unused: x.unusedDays,
            total: x.totalDays })}</span></div>
        <div className={s.rowSide}>{x.billId !== null
          ? say("ct.billedNow") : x.carried > 0 ? say("ct.carried")
            : null}</div></li>))}</ul>}
      <h2 className={s.h2}>{say("ct.pauses")}</h2>
      {c.pauses.length === 0 ? <p className={s.muted}>{say("ct.noPauses")}
      </p> : <ul className={s.rows}>{c.pauses.map((x) => (
        <li key={x.from} className={s.row}><div className={s.rowMain}>
          <span>{say("ct.pauseLine", { from: subs.day(x.from),
            to: x.to === null ? say("ct.open") : subs.day(x.to) })}</span>
        </div></li>))}</ul>}
    </Page>
  );
}
