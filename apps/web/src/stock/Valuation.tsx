import { fils } from "@payroll/engine";
import { hrefOf } from "../demo/route";
import { useLedger } from "../ledger/sources";
import { accountLines } from "../ledger/derive";
import { Money } from "../ui/Money";
import { ReportPage, type Cell } from "../ui/templates";
import { Method, Tabs } from "./Bits";
import { avgExplanation, qtyExplanation, totalExplanation,
  valueExplanation } from "./explain";
import { INVENTORY } from "./model";
import { OPENING_VALUE } from "./seed";
import type { Stock } from "./useStock";
import { totalValue, valuation } from "./world";
import s from "./stock.module.css";

const m = (n: number): Cell => ({ fils: fils(BigInt(n)) });

/** `#/stock/valuation`: quantity, average cost and value per item as at
 * the demo's today, with the bridge to the 1320 balance in the books. */
export function ValuationPage(p: { st: Stock }) {
  const { st } = p;
  const { say, w } = st;
  const api = useLedger();
  const rows = valuation(w, st.today);
  const total = totalValue(rows);
  const lines = accountLines(api.ledger.journals, INVENTORY);
  const books = Number(lines.at(-1)?.running ?? 0n);
  const inBooks = total - OPENING_VALUE;
  const agrees = books === inBooks;
  const movesOf = (id: string) => w.moves.filter((x) => x.itemId === id);
  const named = (i: (typeof rows)[number]["item"]) => ({ ...i,
    name: st.nameOf(i) });
  const date = st.day(st.today);
  const bridge: [string, number][] = [[say("val.total"), total],
    [say("val.opening"), -OPENING_VALUE],
    [say("val.inBooks"), inBooks], [say("val.balance"), books]];
  return (
    <ReportPage title={say("val.title")}
      period={say("val.asAt", { day: date })}
      crumbs={[{ label: say("tab.home"), href: hrefOf("stock") }]}
      figure={{ label: say("val.total"), explanation:
        totalExplanation(say, rows.map((r) => ({ item: named(r.item),
          value: r.value }))),
      value: <Money value={fils(BigInt(total))} size="lg"
        tween={false} /> }}
      meta={(
        <div className={s.metaBox}>
          <Tabs at="valuation" say={say} />
          <Method say={say} />
          <div className={s.bridge} role="group"
            aria-label={say("val.bridge")}>
            {bridge.map(([label, n]) => (
              <div key={label}><span>{label}</span>
                <Money value={fils(BigInt(n))} size="sm" tween={false} />
              </div>))}
            <span className={s.muted}>{say(agrees ? "val.agrees"
              : "val.differs")}</span>
          </div>
        </div>)}
      columns={[{ label: say("val.item") }, { label: say("val.unit") },
        { label: say("val.qty"), end: true },
        { label: say("val.avg"), end: true, money: true },
        { label: say("val.value"), end: true, money: true }]}
      rows={rows.map((r): Cell[] => [`${r.item.code} ${st.nameOf(r.item)}`,
        st.unitOf(r.item.unit), r.qty, m(r.avg), m(r.value)])}
      total={[say("val.total"), "", "", "", m(total)]}
      explain={(row, col) => {
        const r = rows[row];
        if (r === undefined) {
          return col === 4 ? totalExplanation(say, rows.map((x) => ({
            item: named(x.item), value: x.value }))) : undefined;
        }
        const mv = movesOf(r.item.id);
        const i = named(r.item);
        return col === 2 ? qtyExplanation(say, i, mv)
          : col === 3 ? avgExplanation(say, i, mv)
            : col === 4 ? valueExplanation(say, i, mv) : undefined;
      }}
      rowHref={(r) => {
        const x = rows[r];
        return x === undefined ? undefined
          : hrefOf("stock", "items", x.item.id);
      }}
      note={say("val.note", { opening: say("val.openingWord") })}
      csvName={`stock-valuation-${st.today}.csv`}
      pdf={{ sections: [{ heading: say("val.bridge"), kvs: bridge.map(
        ([label, n]): [string, Cell] => [label, m(n)]) },
      { paragraphs: [say("method.line", { rounding:
        say("method.rounding") })] }] }} />
  );
}
