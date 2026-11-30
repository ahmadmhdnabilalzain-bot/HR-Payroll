import { fils } from "@payroll/engine";
import { hrefOf } from "../demo/route";
import { useLedger } from "../ledger/sources";
import { accountLines } from "../ledger/derive";
import { Money } from "../ui/Money";
import { ReportPage, type Cell } from "../ui/templates";
import { Method, Tabs } from "./Bits";
import { placeAvgExplanation, placeQtyExplanation,
  placeValueExplanation, sumUnitsExplanation, sumValueExplanation,
  transitExplanation } from "./explain";
import { INVENTORY, type Item } from "./model";
import { bookTie, lineAvg, lineQty, lineValueOf, placeLabel, valueLines }
  from "./tie";
import type { Stock } from "./useStock";
import s from "./stock.module.css";

const m = (n: number): Cell => ({ fils: fils(BigInt(n)) });

/** `#/stock/valuation`: quantity, average cost and value per item AND
 * location (plus stock in transit) as at the demo's today, with the
 * bridge to the 1320 balance in the books. Every value is a sum of the
 * values the movements stored; nothing is worked out again here. */
export function ValuationPage(p: { st: Stock }) {
  const { st } = p;
  const { say, w, lang } = st;
  const api = useLedger();
  const lines = valueLines(w, st.today);
  const lines1320 = accountLines(api.ledger.journals, INVENTORY);
  const tie = bookTie(w, st.today,
    Number(lines1320.at(-1)?.running ?? 0n));
  const named = (i: Item) => ({ ...i, name: st.nameOf(i) });
  const labelOf = (l: (typeof lines)[number]): string => l.kind === "place"
    ? placeLabel(l.row.place, lang) : say("rep.inTransit");
  const movesAt = (l: (typeof lines)[number]) => l.kind !== "place" ? []
    : w.moves.filter((x) => x.itemId === l.item.id &&
      x.locId === l.row.place.id && x.date <= st.today);
  const date = st.day(st.today);
  const bridge: [string, number][] = [[say("rep.places"), tie.places],
    [say("rep.transit"), tie.transit], [say("val.total"), tie.total],
    [say("val.opening"), -tie.opening],
    [say("val.inBooks"), tie.inBooks], [say("val.balance"), tie.books]];
  const totalExplain = () => sumValueExplanation(say, "stock-total",
    say("x.company"), lines.map((l) => ({ label: `${l.item.code} ${
      st.nameOf(l.item)}, ${labelOf(l)}`, value: lineValueOf(l) })));
  const row = (l: (typeof lines)[number]): Cell[] => [
    `${l.item.code} ${st.nameOf(l.item)}`, labelOf(l),
    st.unitOf(l.item.unit), lineQty(l), m(lineAvg(l)), m(lineValueOf(l))];
  return (
    <ReportPage title={say("val.title")}
      period={say("val.asAt", { day: date })}
      crumbs={[{ label: say("tab.home"), href: hrefOf("stock") }]}
      figure={{ label: say("val.total"), explanation: totalExplain(),
        value: <Money value={fils(BigInt(tie.total))} size="lg"
          tween={false} /> }}
      meta={(
        <div className={s.metaBox}>
          <Tabs at="valuation" say={say} />
          <Method say={say} />
        </div>)}
      columns={[{ label: say("val.item") }, { label: say("rep.loc") },
        { label: say("val.unit") },
        { label: say("val.qty"), end: true },
        { label: say("val.avg"), end: true, money: true },
        { label: say("val.value"), end: true, money: true }]}
      after={(
        <details className={s.metaBox}>
          <summary>{say("val.agreeHead")}</summary>
          <div className={s.bridge} role="group"
            aria-label={say("val.bridge")}>
            {bridge.map(([label, n]) => (
              <div key={label}><span>{label}</span>
                <Money value={fils(BigInt(n))} size="sm" tween={false} />
              </div>))}
            <span className={s.muted}>{say(tie.agrees ? "val.agrees"
              : "val.differs")}</span>
          </div>
        </details>)}
      rows={lines.map(row)}
      total={[say("val.total"), "", "", "", "", m(tie.total)]}
      explain={(r, col) => {
        const l = lines[r];
        if (l === undefined) return col === 5 ? totalExplain() : undefined;
        const i = named(l.item);
        if (l.kind === "transit") {
          return col === 3 ? sumUnitsExplanation(say,
            `stock-transit-qty:${l.x.id}`, `${i.code} ${i.name}, ${
              say("rep.inTransit")}`, [{ label: say("rep.inTransit"),
              n: l.x.qty }])
            : col === 5 ? transitExplanation(say, [l.x]) : undefined;
        }
        const at = labelOf(l);
        const mv = movesAt(l);
        return col === 3 ? placeQtyExplanation(say, i, at, mv)
          : col === 4 ? placeAvgExplanation(say, i, at, mv)
            : col === 5 ? placeValueExplanation(say, i, at, mv)
              : undefined;
      }}
      rowHref={(r) => {
        const x = lines[r];
        return x === undefined ? undefined
          : hrefOf("stock", "items", x.item.id);
      }}
      note={say("val.note", { opening: say("val.openingWord") })}
      csvName={`stock-valuation-${st.today}.csv`}
      pdf={{ landscape: true, sections: [
        { heading: say("val.bridge"), kvs: bridge.map(
          ([label, n]): [string, Cell] => [label, m(n)]) },
        { paragraphs: [say(tie.agrees ? "val.agrees" : "val.differs"),
          say("rep.valNote"), say("method.line", { rounding:
            say("method.rounding") })] }] }} />
  );
}
