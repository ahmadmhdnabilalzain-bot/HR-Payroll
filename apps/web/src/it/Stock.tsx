import { fils } from "@payroll/engine";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { Money } from "../ui/Money";
import { FilterList, StatusPill } from "../ui/templates";
import { useItActions } from "./actions";
import { stockRows, type StockRow } from "./model";
import { Card } from "../ui/kit";

/**
 * `#/it/stock`: the fictional equipment stock (item, in stock,
 * reserved, reorder level). A request at IT's step holds one unit on
 * its own; delivering takes it off the shelf; at or below the reorder
 * level IT gets a Home note. HR and the GM also see the unit cost
 * (masked by Hide amounts); IT sees the class only.
 */
export function Stock() {
  const { data, state } = useDemo();
  const { t: tr } = useLocale();
  const act = useItActions();
  const rows = stockRows(data, state);
  const office = state.role === "hr" || state.role === "gm";
  return (
    <Card pad="none">
    <FilterList title={tr("swFleetIt.isTitle")}
      lede={tr("swFleetIt.isLede")}
      back={{ label: tr("swFleetIt.itBack"), href: hrefOf("it") }}
      rows={rows} rowKey={(r) => r.itemId}
      searchText={(r) => `${r.name} ${r.kind}`}
      segments={[{ id: "all", label: tr("swFleetIt.isSegAll"),
        match: () => true },
        { id: "low", label: tr("swFleetIt.isSegLow"),
          match: (r: StockRow) => r.low }]}
      columns={[
        { key: "n", label: tr("swFleetIt.isColItem"), render: (r) => r.name },
        { key: "k", label: tr("swFleetIt.isColKind"), render: (r) => r.kind },
        { key: "c", label: tr("swFleetIt.isColClass"), render: (r) =>
          tr("swFleetIt.isClass", { class: r.costClass }) },
        { key: "i", label: tr("swFleetIt.isColInStock"), end: true,
          render: (r) =>
          r.inStock },
        { key: "r", label: tr("swFleetIt.isColReserved"), end: true,
          render: (r) =>
          r.reserved },
        { key: "a", label: tr("swFleetIt.isColAvailable"), end: true,
          render: (r) =>
          r.available },
        { key: "l", label: tr("swFleetIt.isColReorder"), end: true,
          render: (r) =>
          r.reorderLevel },
        ...(office ? [{ key: "u", label: tr("swFleetIt.isColCost"),
          end: true, render: (r: StockRow) => (
            <Money value={fils(r.cost)} size="sm" />) }] : []),
        { key: "s", label: tr("swFleetIt.isColStatus"), render: (r) => (
          <StatusPill tone={r.low ? "warn" : "ok"}>{tr(r.low
            ? "swFleetIt.isReorder" : "swFleetIt.isEnough")}</StatusPill>) }]}
      rowActions={(r) => state.role !== "it" ? null : (
        <button type="button" className={`${b.btn} ${b.secondary}`}
          aria-label={tr("swFleetIt.isReceiveAria", { name: r.name })}
          onClick={() => act.restock(r.itemId, 5)}>
          {tr("swFleetIt.isReceive")}</button>
      )}
      empty={tr("swFleetIt.isEmpty")} />
    </Card>
  );
}
