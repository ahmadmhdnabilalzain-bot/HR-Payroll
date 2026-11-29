import { formatDate } from "../i18n/format";
import type { PdfCell, PdfDoc } from "../pdf";
import { tenantConfig } from "../tenant/tenant";
import { daysWord, PAPER_WORD, type Crew, type Paper, type TradeRow }
  from "./model";

/**
 * The module's files. One `PdfDoc` feeds "Download PDF" and the CSV and
 * Excel files beside it. Papers show kind, end date and state as the
 * company's own records hold them; no number on a paper is shown. The
 * words never say a paper is valid in law or that a crew may work: they
 * say what the company entered.
 */
export const LABOUR_BASIS =
  "Read from the company's own records: who is in each crew, the trade " +
  "entered for each person and the end dates of the papers on file. " +
  "Nothing here checks a paper with an authority or says what any rule " +
  "requires; a person decides and books the renewals.";

const day = (iso: string): string => formatDate(iso, "en");
const sub = (today: string): string =>
  `${tenantConfig().identity.name}, as of ${day(today)}`;

/** Every crew with its people, trades and the count of papers due. */
export function crewsDoc(list: readonly Crew[], today: string): PdfDoc {
  return { kind: "list", landscape: true, title: "Site crews",
    subtitle: sub(today),
    sections: [{ table: {
      columns: ["Crew", "Site", "Person", "Role in crew", "Trade",
        "Papers due", "Papers listed"],
      rows: list.flatMap((x) => x.members.map((m): PdfCell[] => [x.name,
        x.site, m.name, m.lead ? "Lead" : "Worker",
        m.trade?.name ?? "None entered",
        m.papers.filter((p) => p.state !== "valid").length,
        m.papers.length])) } },
    { heading: "What this lists", paragraphs: [LABOUR_BASIS] }] };
}

/** One crew: its people, then each paper with its end date. */
export function crewDoc(x: Crew, today: string): PdfDoc {
  return { kind: "report", landscape: true, title: `Crew: ${x.name}`,
    subtitle: sub(today),
    meta: [["Site", x.site], ["People", x.members.length],
      ["Papers ended or ending", x.needing]],
    sections: [
      { heading: "People", table: { columns: ["Person", "Role in crew",
        "Job title", "Trade"],
      rows: x.members.map((m): PdfCell[] => [m.name,
        m.lead ? "Lead" : "Worker", m.role,
        m.trade?.name ?? "None entered"]) } },
      { heading: "Papers", table: { columns: ["Person", "Paper",
        "Ends on", "State", "Renewal"],
      rows: x.members.flatMap((m) => m.papers.map((p): PdfCell[] =>
        [m.name, p.kind, day(p.expiresOn), PAPER_WORD[p.state],
          p.state === "valid" ? "" : p.taskId === null ? "Not booked"
            : "Booked as a task"])) } },
      { heading: "What this lists", paragraphs: [LABOUR_BASIS] }] };
}

/** The papers of every listed crew, ended and ending first. */
export function papersDoc(rows: readonly { crew: string; name: string;
  paper: Paper }[], today: string): PdfDoc {
  return { kind: "list", landscape: true, title: "Crew papers",
    subtitle: sub(today),
    sections: [{ table: {
      columns: ["Crew", "Person", "Paper", "Ends on", "State", "Renewal"],
      rows: rows.map((r): PdfCell[] => [r.crew, r.name, r.paper.kind,
        day(r.paper.expiresOn),
        `${PAPER_WORD[r.paper.state]}: ${daysWord(r.paper.daysLeft)}`,
        r.paper.state === "valid" ? "" : r.paper.taskId === null
          ? "Not booked" : "Booked as a task"]) } },
    { heading: "What this lists", paragraphs: [LABOUR_BASIS] }] };
}

/** Each trade with the people who hold it and their crews. */
export function tradesDoc(rows: readonly TradeRow[], today: string)
  : PdfDoc {
  return { kind: "list", landscape: true, title: "Trades",
    subtitle: sub(today),
    sections: [{ table: {
      columns: ["Trade", "What it covers", "People", "Who", "Crews"],
      rows: rows.map((r): PdfCell[] => [r.trade.name, r.trade.note,
        r.people.length,
        r.people.map((p) => p.name).join(", "),
        [...new Set(r.people.map((p) => p.crew))].join(", ")]) } },
    { heading: "What this lists", paragraphs: [LABOUR_BASIS,
      "A trade is the company's own label for the work a person does on " +
      "site. It carries no pay and no grade."] }] };
}
