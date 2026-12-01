import { longDate } from "../asks/parts";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { FilterList, StatusPill } from "../ui/templates";
import { useItActions } from "./actions";
import { allAssets, type HeldAsset } from "./model";
import { Card } from "../ui/kit";

/**
 * `#/it/assets`: every asset record, with who holds it. Delivery makes
 * the record; a replacement or a leaver's return closes it. IT marks
 * an item returned here.
 */
export function Assets() {
  const { data, state } = useDemo();
  const { t: tr } = useLocale();
  const act = useItActions();
  const rows = allAssets(data, state);
  const name = (id: string): string => data.people.person(id)?.name.en ??
    id;
  return (
    <Card pad="none">
    <FilterList title={tr("swFleetIt.iaTitle")}
      lede={tr("swFleetIt.iaLede")}
      back={{ label: tr("swFleetIt.itBack"), href: hrefOf("it") }}
      rows={rows} rowKey={(a) => a.tag}
      searchText={(a) => `${a.tag} ${a.serial} ${a.model.name} ${
        name(a.employeeId)}`}
      segments={[{ id: "held", label: tr("swFleetIt.iaSegHeld"),
        match: (a: HeldAsset) => !a.returned },
      { id: "old", label: tr("swFleetIt.iaSegOld"), match: (a) =>
        a.old && !a.returned },
      { id: "back", label: tr("swFleetIt.iaSegBack"),
        match: (a) => a.returned },
      { id: "all", label: tr("swFleetIt.iaSegAll"), match: () => true }]}
      rowHref={(a) => a.askId === null
        ? hrefOf("people", a.employeeId, "equipment")
        : hrefOf("it", "requests", a.askId)}
      columns={[
        { key: "t", label: tr("swFleetIt.iaColTag"), render: (a) => a.tag },
        { key: "m", label: tr("swFleetIt.iaColModel"),
          render: (a) => a.model.name },
        { key: "s", label: tr("swFleetIt.iaColSerial"),
          render: (a) => a.serial },
        { key: "h", label: tr("swFleetIt.iaColHeldBy"),
          render: (a) => name(a.employeeId) },
        { key: "d", label: tr("swFleetIt.iaColSince"), end: true,
          render: (a) =>
          longDate(a.since) },
        { key: "x", label: tr("swFleetIt.iaColStatus"), render: (a) => (
          <StatusPill tone={a.returned ? "neutral" : a.old ? "warn"
            : "ok"}>{tr(a.returned ? "swFleetIt.iaStReturned" : a.old
              ? "swFleetIt.iaStOld" : "swFleetIt.iaStHeld")}</StatusPill>) }]}
      rowActions={(a) => state.role !== "it" || a.returned ? null : (
        <button type="button" className={`${b.btn} ${b.secondary}`}
          aria-label={tr("swFleetIt.iaMarkAria", { tag: a.tag })}
          onClick={() => act.returnAsset(a.tag)}>
          {tr("swFleetIt.iaMark")}</button>
      )}
      empty={tr("swFleetIt.iaEmpty")} />
    </Card>
  );
}
