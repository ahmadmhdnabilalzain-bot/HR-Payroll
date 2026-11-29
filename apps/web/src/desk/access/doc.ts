import { formatDate } from "../../i18n/format";
import type { PdfDoc } from "../../pdf/types";
import type { Leaver } from "./model";

/**
 * The access review as one document: each leaver, each company system
 * and whether it is closed, then the equipment still held. The PDF, CSV
 * and Excel files read the same rows. No pay, no personal account.
 */
export function accessDoc(list: readonly Leaver[], today: string): PdfDoc {
  const d = (iso: string): string => formatDate(iso, "en");
  const rows = list.flatMap((l) => l.systems.map((y) => [l.name,
    d(l.lastDay), y.system.name, y.system.owner, y.state === "closed"
      ? `Closed ${d(y.closedOn!)}` : "Open"]));
  const gear = list.flatMap((l) => l.equipment.map((a) => [l.name, a.tag,
    a.model.name]));
  return { kind: "report", landscape: true,
    title: "Access review for leavers",
    subtitle: `As at ${d(today)}`,
    meta: [["People", list.length], ["Systems still open",
      list.reduce((n, l) => n + l.open, 0)]],
    sections: [
      { heading: "Company systems", table: { columns: ["Person",
        "Last day", "System", "Closed by", "State"], rows } },
      { heading: "Equipment still held", table: { columns: ["Person",
        "Tag", "Item"], rows: gear } },
      { heading: "About this review", paragraphs: [
        "It covers the company's own systems only. No personal account, " +
          "private message or personal device is read. A system counts " +
          "as closed when a person marked it so; this list closes " +
          "nothing itself."] }] };
}
