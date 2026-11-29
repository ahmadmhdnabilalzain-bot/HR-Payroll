import { fils } from "@payroll/engine";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import b from "../ui/button.module.css";
import { Money } from "../ui/Money";
import { FilterList, StatusPill } from "../ui/templates";
import { useItActions } from "./actions";
import { stockRows, type StockRow } from "./model";

/**
 * `#/it/stock`: the fictional equipment stock (item, in stock,
 * reserved, reorder level). A request at IT's step holds one unit on
 * its own; delivering takes it off the shelf; at or below the reorder
 * level IT gets a Home note. HR and the GM also see the unit cost
 * (masked by Hide amounts); IT sees the class only.
 */
export function Stock() {
  const { data, state } = useDemo();
  const act = useItActions();
  const rows = stockRows(data, state);
  const office = state.role === "hr" || state.role === "gm";
  return (
    <FilterList title="IT stock"
      lede={"Equipment on the shelf. Reserved units are held for " +
        "requests at IT's step. Items at or below their reorder level " +
        "are flagged."}
      back={{ label: "IT requests", href: hrefOf("it") }}
      rows={rows} rowKey={(r) => r.itemId}
      searchText={(r) => `${r.name} ${r.kind}`}
      segments={[{ id: "all", label: "All", match: () => true },
        { id: "low", label: "Below reorder level",
          match: (r: StockRow) => r.low }]}
      columns={[
        { key: "n", label: "Item", render: (r) => r.name },
        { key: "k", label: "Kind", render: (r) => r.kind },
        { key: "c", label: "Class", render: (r) => `Class ${r.costClass}` },
        { key: "i", label: "In stock", end: true, render: (r) =>
          r.inStock },
        { key: "r", label: "Reserved", end: true, render: (r) =>
          r.reserved },
        { key: "a", label: "Available", end: true, render: (r) =>
          r.available },
        { key: "l", label: "Reorder level", end: true, render: (r) =>
          r.reorderLevel },
        ...(office ? [{ key: "u", label: "Unit cost", end: true,
          render: (r: StockRow) => (
            <Money value={fils(r.cost)} size="sm" />) }] : []),
        { key: "s", label: "Status", render: (r) => (
          <StatusPill tone={r.low ? "warn" : "ok"}>{r.low
            ? "Reorder" : "Enough"}</StatusPill>) }]}
      rowActions={(r) => state.role !== "it" ? null : (
        <button type="button" className={`${b.btn} ${b.secondary}`}
          aria-label={`Receive 5 ${r.name}`}
          onClick={() => act.restock(r.itemId, 5)}>Receive 5</button>
      )}
      empty="No stock items." />
  );
}
