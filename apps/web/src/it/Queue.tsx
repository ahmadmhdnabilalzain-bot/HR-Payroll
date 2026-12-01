import { longDate } from "../asks/parts";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { FilterList, StatusPill } from "../ui/templates";
import type { PdfDoc } from "../pdf";
import {
  forItCount,
  itRows,
  lowStock,
  ownerOf,
  TONE,
  type ItRow,
} from "./model";
import { Card } from "../ui/kit";

const todo = (r: ItRow): boolean => r.atIt && r.view !== "delivered" &&
  r.view !== "declined";

/**
 * `#/it`: IT requests. The IT manager's queue: what to fulfil first,
 * then what waits for a sign-off, then what is done. HR and the GM read
 * it. "For IT" counts the requests at IT's step and the items below
 * their reorder level; it is its own number and never part of "Waiting
 * for a decision". No pay is on this page.
 */
export function Queue() {
  const { data, state } = useDemo();
  const { t: tr } = useLocale();
  const rows = itRows(data, state);
  const low = lowStock(data, state);
  const pdf = (xs: ItRow[]): PdfDoc => ({ kind: "list",
    title: tr("swFleetIt.iqTitle"),
    subtitle: tr("swFleetIt.iqSub", { n: xs.length }),
    sections: [{ table: { columns: [tr("swFleetIt.iqColRequest"),
      tr("swFleetIt.iqColPerson"), tr("swFleetIt.iqColStatus"),
      tr("swFleetIt.iqColTech"), tr("swFleetIt.iqColNeeded")],
      rows: xs.map((r) => [r.name,
      data.people.person(r.employeeId)?.name.en ?? "", r.viewText,
      data.it.team.find((t) => t.id === r.techId)?.name ?? "",
      r.choices.needed === undefined ? "" : longDate(
        r.choices.needed)]) } }] });
  return (
    <Card pad="none">
    <FilterList title={tr("swFleetIt.iqTitle")}
      lede={tr("swFleetIt.iqLede")}
      meta={<span>{low.length === 0 ? tr("swFleetIt.iqMeta", {
        n: forItCount(data, state) }) : tr("swFleetIt.iqMetaLow", {
        n: forItCount(data, state), low: low.length })}</span>}
      rows={rows} rowKey={(r) => r.id} pdf={pdf}
      searchText={(r) => `${r.name} ${r.choices.model ?? ""} ${
        data.people.person(r.employeeId)?.name.en ?? ""}`}
      rowHref={(r) => hrefOf("it", "requests", r.id)}
      segments={[{ id: "act", label: tr("swFleetIt.iqSegAct"),
          match: todo },
        { id: "sign", label: tr("swFleetIt.iqSegSign"),
          match: (r) => r.view === "waiting-signoff" },
        { id: "done", label: tr("swFleetIt.iqSegDone"), match: (r) =>
          r.view === "delivered" || r.view === "declined" },
        { id: "all", label: tr("swFleetIt.iqSegAll"),
          match: () => true }]}
      columns={[
        { key: "n", label: tr("swFleetIt.iqColRequest"),
          render: (r) => `${r.name}${
          r.choices.model === undefined ? "" : `: ${r.choices.model}`}` },
        { key: "p", label: tr("swFleetIt.iqColPerson"), render: (r) =>
          data.people.person(r.employeeId)?.name.en ?? "" },
        { key: "s", label: tr("swFleetIt.iqColStatus"), render: (r) => (
          <StatusPill tone={TONE[r.view]}>{r.viewText}</StatusPill>) },
        { key: "o", label: tr("swFleetIt.iqColOwner"),
          render: (r) => ownerOf(data, r).name },
        { key: "t", label: tr("swFleetIt.iqColTech"), render: (r) =>
          r.atIt ? data.it.team.find((t) => t.id === r.techId)?.name ?? ""
            : tr("swFleetIt.iqNotYet") },
        { key: "c", label: tr("swFleetIt.iqColClass"), render: (r) =>
          r.costClass === null ? tr("swFleetIt.iqNone")
            : tr("swFleetIt.iqClass", { class: r.costClass }) },
        { key: "d", label: tr("swFleetIt.iqColNeeded"), end: true,
          render: (r) =>
          r.choices.needed === undefined ? "" : longDate(
            r.choices.needed) }]}
      empty={tr("swFleetIt.iqEmpty")} />
    </Card>
  );
}
