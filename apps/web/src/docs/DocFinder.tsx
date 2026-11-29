import { useMemo } from "react";
import { DropBar } from "../docread/DropDocument";
import { useDemo } from "../demo/state";
import { StatusPill, FilterList } from "../ui/templates";
import { mayOpen, viewerOf } from "./access";
import { allDocs } from "./catalogue";
import { longDate } from "./facts";
import { docHref } from "./href";
import { OpenDocument } from "./OpenDocument";
import type { DocRecord } from "./types";
import s from "./docs.module.css";

type Group = { id: string; label: string;
  has: (d: DocRecord) => boolean };

const GROUPS: Group[] = [
  { id: "id", label: "Identity papers", has: (d) => d.cls === "id" &&
    d.sensitive },
  { id: "pay", label: "Pay", has: (d) => d.cls === "pay" },
  { id: "letters", label: "Letters and signed", has: (d) =>
    d.kind === "letter" || d.kind === "esign" || d.kind ===
    "gov-letter" },
  { id: "company", label: "Company", has: (d) => d.cls === "company" ||
    d.cls === "policy" },
];

/**
 * `#/doc`: every document the viewer may open, each with its name as
 * the link and an Open button. Documents that exist but are not shown
 * to this person are counted, never listed.
 */
export function DocFinder() {
  const { data, state } = useDemo();
  const viewer = viewerOf(data, state);
  const all = useMemo(() => allDocs({ d: data, s: state }),
    [data, state]);
  const rows = all.filter((d) => mayOpen(viewer, d));
  const hidden = all.length - rows.length;
  return (
    <>
    <DropBar target="employee-doc" />
    <FilterList title="Documents"
      lede={`Every document you may open.${hidden === 0 ? ""
        : ` ${hidden} more exist and are not shown to you.`}`}
      rows={rows} rowKey={(d) => d.id}
      rowHref={(d) => docHref(d.kind, d.subject)}
      searchText={(d) => `${d.title} ${d.holderName} ${d.kind}`}
      searchPlaceholder="Search a name or a paper"
      segments={[{ id: "all", label: "All", match: () => true },
        ...GROUPS.map((g) => ({ id: g.id, label: g.label,
          match: g.has }))]}
      columns={[
        { key: "d", label: "Document", render: (d) => (
          <OpenDocument kind={d.kind} subject={d.subject}>
            {d.title}</OpenDocument>) },
        { key: "h", label: "Holder", render: (d) => d.holderName },
        { key: "n", label: "Number", render: (d) => d.numberMasked ?? "" },
        { key: "e", label: "Ends", render: (d) => d.expiresOn === null
          ? "" : longDate(d.expiresOn) },
        { key: "s", label: "Status", render: (d) => d.daysLeft === null
          ? <span className={s.muted}>On file</span>
          : <StatusPill tone={d.daysLeft < 0 ? "stop"
            : d.daysLeft <= 30 ? "warn" : "done"}>{d.daysLeft < 0
            ? "Expired" : d.daysLeft <= 30 ? "Ends soon" : "Valid"}
          </StatusPill> }]}
      rowActions={(d) => <OpenDocument kind={d.kind} subject={d.subject}
        variant="button">Open</OpenDocument>}
      empty="No documents to show." />
    </>
  );
}
