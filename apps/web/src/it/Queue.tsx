import { longDate } from "../asks/parts";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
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
  const rows = itRows(data, state);
  const low = lowStock(data, state);
  const pdf = (xs: ItRow[]): PdfDoc => ({ kind: "list",
    title: "IT requests", subtitle: `${xs.length} requests`,
    sections: [{ table: { columns: ["Request", "Person", "Status",
      "Technician", "Needed by"], rows: xs.map((r) => [r.name,
      data.people.person(r.employeeId)?.name.en ?? "", r.viewText,
      data.it.team.find((t) => t.id === r.techId)?.name ?? "",
      r.choices.needed === undefined ? "" : longDate(
        r.choices.needed)]) } }] });
  return (
    <FilterList title="IT requests"
      lede={"What staff asked IT for, in the order to act on it. The " +
        "stock is held for a request once its sign-offs are done."}
      meta={<span>For IT: {forItCount(data, state)}
        {low.length === 0 ? "" : ` (${low.length} below reorder ` +
          "level)"}</span>}
      rows={rows} rowKey={(r) => r.id} pdf={pdf}
      searchText={(r) => `${r.name} ${r.choices.model ?? ""} ${
        data.people.person(r.employeeId)?.name.en ?? ""}`}
      rowHref={(r) => hrefOf("it", "requests", r.id)}
      segments={[{ id: "act", label: "To fulfil", match: todo },
        { id: "sign", label: "Waiting for sign-off",
          match: (r) => r.view === "waiting-signoff" },
        { id: "done", label: "Done", match: (r) =>
          r.view === "delivered" || r.view === "declined" },
        { id: "all", label: "All", match: () => true }]}
      columns={[
        { key: "n", label: "Request", render: (r) => `${r.name}${
          r.choices.model === undefined ? "" : `: ${r.choices.model}`}` },
        { key: "p", label: "Person", render: (r) =>
          data.people.person(r.employeeId)?.name.en ?? "" },
        { key: "s", label: "Status", render: (r) => (
          <StatusPill tone={TONE[r.view]}>{r.viewText}</StatusPill>) },
        { key: "o", label: "Owner", render: (r) => ownerOf(data, r).name },
        { key: "t", label: "Technician", render: (r) =>
          r.atIt ? data.it.team.find((t) => t.id === r.techId)?.name ?? ""
            : "Not yet" },
        { key: "c", label: "Class", render: (r) => r.costClass === null
          ? "None" : `Class ${r.costClass}` },
        { key: "d", label: "Needed by", end: true, render: (r) =>
          r.choices.needed === undefined ? "" : longDate(
            r.choices.needed) }]}
      empty={"No IT requests yet. A request from the Request something " +
        "page appears here once it is sent."} />
  );
}
