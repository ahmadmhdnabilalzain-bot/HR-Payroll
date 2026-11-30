import { longDate } from "../asks/parts";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import b from "../ui/button.module.css";
import { FilterList, StatusPill } from "../ui/templates";
import { useItActions } from "./actions";
import { allAssets, type HeldAsset } from "./model";

/**
 * `#/it/assets`: every asset record, with who holds it. Delivery makes
 * the record; a replacement or a leaver's return closes it. IT marks
 * an item returned here.
 */
export function Assets() {
  const { data, state } = useDemo();
  const act = useItActions();
  const rows = allAssets(data, state);
  const name = (id: string): string => data.people.person(id)?.name.en ??
    id;
  return (
    <FilterList title="Equipment records"
      lede="Every device with its asset tag and serial, and who holds it."
      back={{ label: "IT requests", href: hrefOf("it") }}
      rows={rows} rowKey={(a) => a.tag}
      searchText={(a) => `${a.tag} ${a.serial} ${a.model.name} ${
        name(a.employeeId)}`}
      segments={[{ id: "held", label: "Held", match: (a: HeldAsset) =>
        !a.returned },
      { id: "old", label: "Due for replacement", match: (a) =>
        a.old && !a.returned },
      { id: "back", label: "Returned", match: (a) => a.returned },
      { id: "all", label: "All", match: () => true }]}
      rowHref={(a) => a.askId === null
        ? hrefOf("people", a.employeeId, "equipment")
        : hrefOf("it", "requests", a.askId)}
      columns={[
        { key: "t", label: "Asset tag", render: (a) => a.tag },
        { key: "m", label: "Model", render: (a) => a.model.name },
        { key: "s", label: "Serial", render: (a) => a.serial },
        { key: "h", label: "Held by", render: (a) => name(a.employeeId) },
        { key: "d", label: "Since", end: true, render: (a) =>
          longDate(a.since) },
        { key: "x", label: "Status", render: (a) => (
          <StatusPill tone={a.returned ? "neutral" : a.old ? "warn"
            : "ok"}>{a.returned ? "Returned" : a.old
              ? "Old, replace" : "Held"}</StatusPill>) }]}
      rowActions={(a) => state.role !== "it" || a.returned ? null : (
        <button type="button" className={`${b.btn} ${b.secondary}`}
          aria-label={`Mark returned, ${a.tag}`}
          onClick={() => act.returnAsset(a.tag)}>Mark returned</button>
      )}
      empty="No equipment records." />
  );
}
