import { fils } from "@payroll/engine";
import { hrefOf } from "../demo/route";
import type { Cell } from "../lib/csv";
import { ReportPage } from "../ui/templates";
import { Page, Tabs } from "./Bits";
import { balanceExplain } from "./explain-bill";
import { contractsOfKey, counts, customerLines, statementRows }
  from "./statement";
import type { Subs } from "./useSubs";
import s from "./subscriptions.module.css";

const f = (n: number): Cell => ({ fils: fils(BigInt(n)) });

/**
 * `#/subscriptions/statements`: who has a contract. With an id, one
 * customer's statement: every bill with its invoice, what was received
 * and what is owed. Bills of the opening history count as billed and
 * settled before the demo's window, and say so.
 */
export function Statements(p: { subs: Subs; id?: string }) {
  const { subs } = p;
  const { say, today } = subs;
  if (p.id === undefined) {
    const list = customerLines(subs.state);
    return (
      <ReportPage id="subs-statements-title" title={say("st.title")}
        period={say("st.asOf", { day: subs.day(today) })}
        columns={[{ label: say("st.customer") },
          { label: say("st.contracts"), end: true },
          { label: say("st.billed"), end: true, money: true },
          { label: say("st.received"), end: true, money: true },
          { label: say("st.owed"), end: true, money: true }]}
        rows={list.map((x) => [x.name, x.contracts, f(x.billed),
          f(x.received), f(x.owed)])}
        note={list.length === 0 ? say("st.none") : say("st.note")}
        csvName="subscription-customers.csv"
        crumbs={[{ label: say("tab.home"), href: hrefOf("subscriptions") }]}
        rowHref={(k) => list[k] === undefined ? undefined
          : hrefOf("subscriptions", "statements", list[k]!.key)} />
    );
  }
  const owned = contractsOfKey(subs.p, p.id);
  if (owned.length === 0) {
    return <Page title={say("st.title")}><Tabs at="statements" say={say} />
      <p className={s.muted}>{say("st.gone")}</p></Page>;
  }
  const name = owned[0]!.party.name;
  const rows = statementRows(subs.state, p.id);
  const billed = rows.filter(counts).reduce((a, r) => a + r.total, 0);
  const received = rows.reduce((a, r) => a + r.received, 0);
  const explain = (row: number, col: number) => {
    if (col !== 5) return undefined;
    const part = (row >= rows.length ? rows : rows.slice(0, row + 1));
    return balanceExplain(`${p.id}:${row}`, name,
      part.filter(counts).reduce((a, r) => a + r.total, 0),
      part.reduce((a, r) => a + r.received, 0), today, say);
  };
  return (
    <ReportPage id="subs-statement-title"
      title={say("st.pageTitle", { name })}
      period={say("st.asOf", { day: subs.day(today) })}
      columns={[{ label: say("st.date") }, { label: say("st.doc") },
        { label: say("st.state") },
        { label: say("st.billed"), end: true, money: true },
        { label: say("st.received"), end: true, money: true },
        { label: say("st.balance"), end: true, money: true }]}
      rows={rows.map((r, k) => {
        const run = rows.slice(0, k + 1);
        const bal = run.filter(counts).reduce((a, x) => a + x.total, 0) -
          run.reduce((a, x) => a + x.received, 0);
        return [subs.day(r.bill.from),
          `${r.contract.ref} ${r.number === "" ? r.bill.id : r.number}`,
          say(`bl.is.${r.shown}`), counts(r) ? f(r.total) : "-",
          r.received === 0 ? "-" : f(r.received), f(bal)];
      })}
      total={[say("st.total"), "", "", f(billed), f(received),
        f(billed - received)]}
      explain={explain}
      note={rows.length === 0 ? say("st.empty") : say("st.noteOne")}
      csvName={`subscription-statement-${p.id}.csv`}
      crumbs={[{ label: say("st.title"), href: hrefOf("subscriptions",
        "statements") }]}
      rowHref={(k) => rows[k] === undefined ? undefined
        : hrefOf("subscriptions", "contracts", rows[k]!.contract.id)} />
  );
}
