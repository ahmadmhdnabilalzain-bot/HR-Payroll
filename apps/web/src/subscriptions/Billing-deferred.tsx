import { fils } from "@payroll/engine";
import { Explainable } from "../components/explain/Explain";
import { money, type Explanation } from "../components/explain/types";
import { Amt } from "./Bits";
import { deferredRows, monthKeys, tieOut, type DefRow } from "./deferred";
import type { Fils } from "./model";
import type { Subs } from "./useSubs";
import type { Say } from "./words";
import s from "./subscriptions.module.css";

const m = (n: Fils) => money(fils(BigInt(n)));

function rowExplain(r: DefRow, say: Say): Explanation {
  return { id: `subs-def:${r.bill.id}`, title: say("bl.def.exTitle"),
    subject: `${r.contract.ref}, ${r.contract.party.name}`,
    summary: say(r.inBooks ? "bl.def.exBooks" : "bl.def.exOpening"),
    result: { label: say("bl.deferred"), value: m(r.deferred) },
    inputs: [{ label: say("bl.net"), value: m(r.bill.net),
      from: say("exb.fromBill") }],
    rules: [{ text: say("bl.def.exRule"), status: "convention",
      statusLabel: null, citation: say("exb.ownRule") }],
    steps: [{ text: say("bl.net"), value: m(r.bill.net), op: "add" },
      { text: say("bl.def.earned"), value: m(r.earned), op: "less" },
      { text: say("bl.deferred"), value: m(r.deferred), op: "total" }],
    notComputed: [say("exb.revNot")], scope: say("exb.scopeBooks") };
}

/** Deferred revenue schedule: per bill, per coming month, and a tie-out
 * to account 2420 (what the books hold) against the opening history. */
export function Deferred(p: { subs: Subs }) {
  const { subs } = p;
  const { say, state, today } = subs;
  const all = deferredRows(state, today);
  const t = tieOut(state, today);
  // One row per contract and place; a contract fully earned is left out.
  const groups = new Map<string, DefRow & { n: number }>();
  for (const r of all) {
    const k = `${r.contract.id}:${r.inBooks}`;
    const g = groups.get(k);
    groups.set(k, g === undefined ? { ...r, n: 1 } : { ...g, n: g.n + 1,
      earned: g.earned + r.earned, deferred: g.deferred + r.deferred,
      bill: { ...g.bill, net: g.bill.net + r.bill.net } });
  }
  const rows = [...groups.values()].filter((r) => r.deferred > 0);
  const months = monthKeys(today, 6);
  const sum = (inBooks: boolean, k: string): number => all
    .filter((r) => r.inBooks === inBooks)
    .reduce((a, r) => a + (r.months[k] ?? 0), 0);
  const later = (inBooks: boolean): number => all
    .filter((r) => r.inBooks === inBooks).reduce((a, r) => a +
      Object.entries(r.months).filter(([k]) => !months.includes(k))
        .reduce((x, [, v]) => x + v, 0), 0);
  return (
    <>
      <h2 className={s.h2}>{say("bl.def.title")}</h2>
      <p className={s.muted}>{say("bl.def.intro")}</p>
      <div className={s.scroll}>
        <table className={s.table}>
          <caption className={s.muted}>{say("bl.def.tie")}</caption>
          <tbody>
            <tr><th scope="row">{say("bl.def.booked")}</th>
              <td className={s.num}><Amt n={t.booked} /></td></tr>
            <tr><th scope="row">{say("bl.def.opening")}</th>
              <td className={s.num}><Amt n={t.opening} /></td></tr>
            <tr><th scope="row">{say("bl.def.total")}</th>
              <td className={s.num}><Amt n={t.total} /></td></tr>
          </tbody>
        </table></div>
      {rows.length === 0 && <p className={s.muted}>{say("bl.def.none")}</p>}
      {rows.length > 0 && <div className={s.scroll}>
        <table className={s.table}>
          <thead><tr><th>{say("bl.bill")}</th><th>{say("bl.contract")}</th>
            <th>{say("bl.def.kind")}</th>
            <th className={s.num}>{say("bl.net")}</th>
            <th className={s.num}>{say("bl.def.earned")}</th>
            <th className={s.num}>{say("bl.deferred")}</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={`${r.contract.id}${r.inBooks}`}>
                <td>{say("bl.def.bills", { n: r.n })}</td>
                <td>{r.contract.ref} {r.contract.party.name}</td>
                <td>{say(r.inBooks ? "bl.def.kindBooks"
                  : "bl.def.kindOpening")}</td>
                <td className={s.num}><Amt n={r.bill.net} /></td>
                <td className={s.num}><Amt n={r.earned} /></td>
                <td className={s.num}><Explainable
                  explanation={rowExplain(r, say)}>
                  <Amt n={r.deferred} /></Explainable></td></tr>))}
          </tbody>
        </table></div>}
      <h3 className={s.h2}>{say("bl.def.next")}</h3>
      <div className={s.scroll}>
        <table className={s.table}>
          <thead><tr><th>{say("bl.def.kind")}</th>
            {months.map((k) => <th key={k} className={s.num}>{k}</th>)}
            <th className={s.num}>{say("bl.def.later")}</th></tr></thead>
          <tbody>
            {([true, false] as const).map((b) => (
              <tr key={String(b)}>
                <td>{say(b ? "bl.def.kindBooks" : "bl.def.kindOpening")}</td>
                {months.map((k) => <td key={k} className={s.num}>
                  <Amt n={sum(b, k)} /></td>)}
                <td className={s.num}><Amt n={later(b)} /></td></tr>))}
          </tbody>
        </table></div>
    </>
  );
}
