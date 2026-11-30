import { fils } from "@payroll/engine";
import { hrefOf } from "../demo/route";
import { Money } from "../ui/Money";
import { ReportPage, type Cell } from "../ui/templates";
import { Method, Tabs } from "./Bits";
import { sumUnitsExplanation, sumValueExplanation,
  transitExplanation } from "./explain";
import type { Place } from "./model";
import { placeLabel, transitAsOf } from "./tie";
import type { Stock } from "./useStock";
import { valuationByPlace, type PlaceRow } from "./world";
import s from "./stock.module.css";

const m = (n: number): Cell => ({ fils: fils(BigInt(n)) });
const sum = (xs: readonly number[]): number => xs.reduce((a, b) => a + b, 0);

/** The places as a tree: each warehouse, then what is inside it, with
 * its depth; a place whose parent is missing counts as a top one. */
export function treeOrder(places: readonly Place[]):
  { place: Place; depth: number }[] {
  const ids = new Set(places.map((x) => x.id));
  const kids = (id: string | null): Place[] => places.filter((x) =>
    (x.parent !== null && ids.has(x.parent) ? x.parent : null) === id)
    .sort((a, b) => a.code < b.code ? -1 : a.code > b.code ? 1 : 0);
  const out: { place: Place; depth: number }[] = [];
  const seen = new Set<string>();
  const walk = (id: string | null, depth: number): void => {
    for (const x of kids(id)) {
      if (seen.has(x.id)) continue;
      seen.add(x.id);
      out.push({ place: x, depth });
      walk(x.id, depth + 1);
    }
  };
  walk(null, 0);
  return out;
}

const freeOf = (r: PlaceRow): number => Math.max(0, r.qty - r.reserved);

/** `#/stock/by-place`: stock by location. Each row is what is held at
 * that place itself (so the rows add up), then what is in transit; the
 * total is the value of stock, the same figure as the valuation. */
export function ByPlacePage(p: { st: Stock; rest: string[] }) {
  const { st } = p;
  const { say, w, lang } = st;
  const rows = valuationByPlace(w, st.today);
  const transit = transitAsOf(w, st.today);
  const at = (id: string): PlaceRow[] => rows.filter((r) =>
    r.place.id === id && r.qty > 0);
  const tree = treeOrder(w.places);
  const tUnits = sum(transit.map((x) => x.qty));
  const tValue = sum(transit.map((x) => x.value));
  const tItems = new Set(transit.map((x) => x.itemId)).size;
  const all = rows.filter((r) => r.qty > 0);
  const total = sum(rows.map((r) => r.value)) + tValue;
  const subject = (x: Place) => placeLabel(x, lang);
  const lineOf = (r: PlaceRow) => `${r.item.code} ${st.nameOf(r.item)}`;
  const valueTotal = () => sumValueExplanation(say, "stock-by-place",
    say("x.company"), [...tree.map(({ place }) => ({ label: subject(place),
      value: sum(rows.filter((r) => r.place.id === place.id)
        .map((r) => r.value)) })),
    ...(transit.length === 0 ? [] : [{ label: say("rep.inTransit"),
      value: tValue }])]);
  const unitsTotal = () => sumUnitsExplanation(say, "stock-by-place-units",
    say("x.company"), [...tree.map(({ place }) => ({ label: subject(place),
      n: sum(at(place.id).map((r) => r.qty)) })),
    ...(transit.length === 0 ? [] : [{ label: say("rep.inTransit"),
      n: tUnits }])]);
  const body: Cell[][] = tree.map(({ place, depth }): Cell[] => {
    const mine = at(place.id);
    return [`${"  ".repeat(depth)}${subject(place)}`,
      say(`rep.kind.${place.kind}`), mine.length,
      sum(mine.map((r) => r.qty)),
      m(sum(rows.filter((r) => r.place.id === place.id)
        .map((r) => r.value))),
      sum(mine.map((r) => r.reserved)), sum(mine.map(freeOf))];
  });
  const rowsAll: Cell[][] = transit.length === 0 ? body
    : [...body, [say("rep.inTransit"), "", tItems, tUnits, m(tValue), "",
      ""]];
  const kinds = new Set([...all.map((r) => r.item.id),
    ...transit.map((x) => x.itemId)]).size;
  const totalRow: Cell[] = [say("val.total"), "", kinds,
    sum(all.map((r) => r.qty)) + tUnits, m(total),
    sum(all.map((r) => r.reserved)), sum(all.map(freeOf))];
  return (
    <ReportPage title={say("rep.bpTitle")}
      period={say("rep.bpAsAt", { day: st.day(st.today) })}
      crumbs={[{ label: say("tab.home"), href: hrefOf("stock") }]}
      figure={{ label: say("val.total"), explanation: valueTotal(),
        value: <Money value={fils(BigInt(total))} size="lg"
          tween={false} /> }}
      meta={(
        <div className={s.metaBox}>
          <Tabs at="by-place" say={say} />
          <Method say={say} />
        </div>)}
      columns={[{ label: say("rep.bpLoc") }, { label: say("rep.bpKind") },
        { label: say("rep.bpItems"), end: true },
        { label: say("rep.bpUnits"), end: true },
        { label: say("rep.bpValue"), end: true, money: true },
        { label: say("rep.bpReserved"), end: true },
        { label: say("rep.bpFree"), end: true }]}
      rows={rowsAll}
      total={totalRow}
      explain={(r, col) => {
        const x = tree[r];
        if (x === undefined) {
          if (r === tree.length && transit.length > 0) {
            return col === 3 ? sumUnitsExplanation(say,
              "stock-transit-units", say("rep.inTransit"), transit.map(
                (t) => ({ label: t.id.toUpperCase(), n: t.qty })))
              : col === 4 ? transitExplanation(say, transit) : undefined;
          }
          return r !== rowsAll.length ? undefined : col === 3
            ? unitsTotal() : col === 4 ? valueTotal() : undefined;
        }
        const mine = at(x.place.id);
        const label = subject(x.place);
        return col === 3 ? sumUnitsExplanation(say,
          `stock-place-units:${x.place.id}`, label, mine.map((q) => ({
            label: lineOf(q), n: q.qty })))
          : col === 4 ? sumValueExplanation(say,
            `stock-place-value:${x.place.id}`, label, rows.filter((q) =>
              q.place.id === x.place.id).map((q) => ({ label: lineOf(q),
              value: q.value }))) : undefined;
      }}
      rowHref={(r) => {
        const x = tree[r];
        return x === undefined ? undefined
          : hrefOf("stock", "locations", x.place.id);
      }}
      note={say("rep.bpNote")}
      csvName={`stock-by-location-${st.today}.csv`}
      pdf={{ landscape: true, sections: [
        { paragraphs: [say("rep.bpNote"), say("method.line", { rounding:
          say("method.rounding") })] }] }} />
  );
}
